// ---------- Sound effects
// Restore the player's saved sound preference.
let isMuted = false
try {
  isMuted = localStorage.getItem('bw-muted') === '1'
} catch (e) {}
let audioContext = null
// Create or reuse the browser audio context for sound effects.
function getAudioContext() {
  if (!audioContext) {
    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)()
    } catch (e) {
      return null
    }
  }
  if (audioContext.state === 'suspended') audioContext.resume()
  return audioContext
}
// Play a synthesized tone with an optional frequency sweep.
function playTone(frequency, startDelay, duration, waveform = 'sine', volume = 0.15, endFrequency) {
  const context = getAudioContext()
  if (!context) return
  const startTime = context.currentTime + startDelay
  const oscillator = context.createOscillator()
  const gainNode = context.createGain()
  oscillator.type = waveform
  oscillator.frequency.setValueAtTime(frequency, startTime)
  if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, startTime + duration)
  gainNode.gain.setValueAtTime(0, startTime)
  gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.01)
  gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration)
  oscillator.connect(gainNode).connect(context.destination)
  oscillator.start(startTime)
  oscillator.stop(startTime + duration + 0.02)
}
// Add one short filtered noise hit to a sound effect.
function playKnock(startDelay, volume = 0.25) {
  const context = getAudioContext()
  if (!context) return
  const bufferDuration = 0.045
  const noiseBuffer = context.createBuffer(
    1,
    Math.floor(context.sampleRate * bufferDuration),
    context.sampleRate,
  )
  const noiseSamples = noiseBuffer.getChannelData(0)
  for (let sampleIndex = 0; sampleIndex < noiseSamples.length; sampleIndex++) {
    noiseSamples[sampleIndex] =
      (Math.random() * 2 - 1) * Math.pow(1 - sampleIndex / noiseSamples.length, 3)
  }
  const source = context.createBufferSource()
  source.buffer = noiseBuffer
  const filter = context.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 1500 + Math.random() * 1200
  filter.Q.value = 1.2
  const gainNode = context.createGain()
  gainNode.gain.value = Math.max(0.02, volume)
  source.connect(filter).connect(gainNode).connect(context.destination)
  source.start(context.currentTime + startDelay)
}
// Play filtered white noise with a volume envelope and optional frequency sweep.
function playFilteredNoise(startDelay, duration, startFrequency, endFrequency, volume = 0.08) {
  const context = getAudioContext()
  if (!context) return
  const startTime = context.currentTime + startDelay
  const sampleCount = Math.floor(context.sampleRate * duration)
  const noiseBuffer = context.createBuffer(1, sampleCount, context.sampleRate)
  const noiseSamples = noiseBuffer.getChannelData(0)
  for (let sampleIndex = 0; sampleIndex < sampleCount; sampleIndex++) {
    noiseSamples[sampleIndex] = Math.random() * 2 - 1
  }
  const source = context.createBufferSource()
  source.buffer = noiseBuffer
  const bandpassFilter = context.createBiquadFilter()
  bandpassFilter.type = 'bandpass'
  bandpassFilter.Q.value = 1.2
  bandpassFilter.frequency.setValueAtTime(startFrequency, startTime)
  bandpassFilter.frequency.exponentialRampToValueAtTime(endFrequency, startTime + duration)
  const gainNode = context.createGain()
  gainNode.gain.setValueAtTime(0, startTime)
  gainNode.gain.linearRampToValueAtTime(volume, startTime + duration * 0.3)
  gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration)
  source.connect(bandpassFilter).connect(gainNode).connect(context.destination)
  source.start(startTime)
  source.stop(startTime + duration + 0.02)
}
// Map game events to the synthesized sounds they play.
const SOUND_EFFECTS = {
  deal: () => playFilteredNoise(0, 0.22, 900, 3200, 0.07),
  flip: () => {
    playFilteredNoise(0, 0.09, 2500, 1200, 0.06)
    playFilteredNoise(0.09, 0.07, 1800, 900, 0.05)
  },
  pop: () => playTone(520, 0, 0.09, 'sine', 0.09, 880),
  tap: () => playTone(700, 0, 0.05, 'sine', 0.05),
  roll: () =>
    [0, 0.07, 0.13, 0.2, 0.27, 0.36, 0.45, 0.6, 0.68, 0.8, 0.95, 1.12].forEach(
      (startDelay, knockIndex) => playKnock(startDelay, 0.3 - knockIndex * 0.02),
    ),
  right: () => {
    playTone(660, 0, 0.14, 'triangle', 0.16)
    playTone(990, 0.11, 0.24, 'triangle', 0.16)
  },
  wrong: () => {
    playTone(233, 0, 0.18, 'sawtooth', 0.06, 190)
    playTone(185, 0.16, 0.28, 'sawtooth', 0.06, 150)
  },
  streak: () =>
    [523, 659, 784, 1047].forEach((frequency, noteIndex) =>
      playTone(frequency, noteIndex * 0.07, 0.2, 'triangle', 0.13),
    ),
  win: () =>
    [523, 659, 784, 1047, 784, 1047].forEach((frequency, noteIndex) =>
      playTone(frequency, noteIndex * 0.12, 0.32, 'triangle', 0.14),
    ),
}
// Play a named sound and optionally vibrate on supported devices.
function playSoundEffect(soundName, vibrationPattern) {
  if (isMuted) return
  try {
    SOUND_EFFECTS[soundName]()
  } catch (e) {}
  if (vibrationPattern)
    try {
      navigator.vibrate && navigator.vibrate(vibrationPattern)
    } catch (e) {}
}

// Undo history and automatic game saving.
let undoHistory = []
// Save the current game state so the latest action can be reverted.
function saveUndoSnapshot() {
  undoHistory.push(
    JSON.stringify({
      S: { ...gameState, toast: null, overlay: null, animDie: false, confettiNow: false },
      ROT: dieRotation,
      SPINS: dieSpinCount,
    }),
  )
  if (undoHistory.length > 40) undoHistory.shift()
}
// Restore the most recent snapshot and notify the player.
function undoLastAction() {
  if (!undoHistory.length) return
  const snapshot = JSON.parse(undoHistory.pop())
  gameState = snapshot.S
  dieRotation = snapshot.ROT
  dieSpinCount = snapshot.SPINS
  showToast('Last action undone')
}
// Persist an active game while retaining the existing localStorage format.
function persistGame() {
  try {
    if (getCurrentGame() && !['results', 'review'].includes(gameState.screen))
      localStorage.setItem(
        'bw-save',
        JSON.stringify({
          S: { ...gameState, toast: null, overlay: null, animDie: false, confettiNow: false },
          ROT: dieRotation,
          SPINS: dieSpinCount,
          at: Date.now(),
        }),
      )
  } catch (e) {}
}
// Remove the locally saved game when it is finished or discarded.
function clearSavedGame() {
  try {
    localStorage.removeItem('bw-save')
  } catch (e) {}
}

// Screen wake lock, fullscreen mode, and confetti.
let wakeLock = null
// Keep the device screen awake while a game is active when supported.
async function keepScreenAwake(showNotification) {
  try {
    if ('wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen')
      wakeLock.addEventListener('release', () => {
        wakeLock = null
      })
      if (showNotification) showToast('The screen stays on during the game')
    }
  } catch (e) {}
}
// Reacquire the wake lock when a saved game returns to the foreground.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && getCurrentGame()) keepScreenAwake(false)
})
// Toggle browser fullscreen mode, showing a message if the request is denied.
async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch (e) {
    showToast("Full screen isn't available in this view")
  }
}
// Refresh the fullscreen control label after browser fullscreen changes.
document.addEventListener('fullscreenchange', () => renderApp())
// Draw a short celebratory animation over the application.
function showConfetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const canvas = document.createElement('canvas')
  canvas.className = 'confetti'
  applicationRoot.appendChild(canvas)
  const canvasWidth = (canvas.width = applicationRoot.clientWidth * devicePixelRatio)
  const canvasHeight = (canvas.height = applicationRoot.clientHeight * devicePixelRatio)
  const context = canvas.getContext('2d')
  const colors = ['#e4572e', '#2e9e5b', '#7b4fc9', '#f0a202', '#18181b']
  const particles = Array.from({ length: 160 }, () => ({
    x: canvasWidth / 2 + (Math.random() - 0.5) * canvasWidth * 0.3,
    y: canvasHeight * 0.35,
    vx: (Math.random() - 0.5) * canvasWidth * 0.03,
    vy: -Math.random() * canvasHeight * 0.03 - canvasHeight * 0.008,
    rotation: Math.random() * Math.PI,
    rotationSpeed: (Math.random() - 0.5) * 0.3,
    size: (6 + Math.random() * 6) * devicePixelRatio,
    color: colors[randomInt(colors.length)],
    isRectangle: randomInt(2),
  }))
  let frameCount = 0
  ;(function drawFrame() {
    context.clearRect(0, 0, canvasWidth, canvasHeight)
    for (const particle of particles) {
      particle.vy += canvasHeight * 0.0009
      particle.vx *= 0.99
      particle.x += particle.vx
      particle.y += particle.vy
      particle.rotation += particle.rotationSpeed
      context.save()
      context.translate(particle.x, particle.y)
      context.rotate(particle.rotation)
      context.fillStyle = particle.color
      if (particle.isRectangle)
        context.fillRect(-particle.size / 2, -particle.size / 4, particle.size, particle.size / 2)
      else {
        context.beginPath()
        context.arc(0, 0, particle.size / 3, 0, 7)
        context.fill()
      }
      context.restore()
    }
    if (++frameCount < 200) requestAnimationFrame(drawFrame)
    else canvas.remove()
  })()
}
