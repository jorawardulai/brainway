// ---------- Shared layout and responsive components
// Determine whether the application container is wide enough for desktop layout.
const isDesktopLayout = () => document.getElementById('app').clientWidth >= 880

// Render a page title bar with an optional navigation action and status label.
function renderTopBar(backLabel, statusLabel = '', actionName = 'back') {
  return `<div class="topbar">${backLabel !== null ? `<button class="back" data-a="${actionName}">${renderIcon('chevL')}${escapeHtml(backLabel)}</button>` : ''}<span class="grow"></span><span class="small muted">${statusLabel}</span></div>`
}

// Render the undo, sound, and fullscreen controls.
function renderToolButtons(includeUndoButton = true) {
  const isFullscreen = !!document.fullscreenElement
  return `<div class="tools">${includeUndoButton ? `<button class="iconbtn" data-a="undo" aria-label="Undo last action" title="Undo last action" ${undoHistory.length ? '' : 'disabled'}>${renderIcon('undo', 'l')}</button>` : ''}<button class="iconbtn" data-a="mute" aria-label="${isMuted ? 'Turn sound on' : 'Mute'}" title="${isMuted ? 'Sound off' : 'Sound on'}">${renderIcon(isMuted ? 'volx' : 'vol', 'l')}</button><button class="iconbtn" data-a="fs" aria-label="Full screen" title="Full screen">${renderIcon(isFullscreen ? 'min' : 'max', 'l')}</button></div>`
}

// Render the active round and the game-wide controls.
function renderGameHeader() {
  return `<div class="topbar"><b class="grow">Round ${getCurrentGame().round}</b>${renderToolButtons()}<button class="iconbtn" data-a="menu" aria-label="Game menu">${renderIcon('menu', 'l')}</button></div>`
}

// Show progress through the three game setup steps.
const renderSetupProgress = (stepNumber) =>
  `<div class="steps">${[1, 2, 3].map((step) => `<i class="${step <= stepNumber ? 'on' : ''}"></i>`).join('')}</div>`

// Render a board colour swatch.
const renderColourSwatch = (colorId, className = '') =>
  `<span class="sw c-${colorId} ${className}"></span>`

// Get the display name for a board colour.
const getColourName = (colorId) => COLORS.find((color) => color.id === colorId).name

// Render player chips and highlight the player whose turn it is.
function renderPlayerStrip() {
  return `<div class="strip">${gameState.players.map((playerName, playerIndex) => `<span class="pchip ${playerIndex === getCurrentGame().turn ? 'on' : ''}">${escapeHtml(playerName)}</span>`).join('')}</div>`
}

// Check whether the current screen is part of an active game turn.
const isGameScreen = () =>
  getCurrentGame() && ['turn', 'question', 'feedback', 'free', 'die'].includes(gameState.screen)

// Render the floating button used to declare a winner.
const renderWinnerButton = (playerName = '') =>
  `<button class="fab-win" data-a="declare" ${playerName ? `data-p="${escapeHtml(playerName)}"` : ''} aria-label="Declare a winner" title="Declare a winner">${renderIcon('trophy', 'l')}</button>`

// Render the mobile screen shell and its optional bottom action area.
function renderMobileLayout(body, footerContent = '') {
  const hasFloatingWinnerButton = isGameScreen()
  return `<div class="screen ${hasFloatingWinnerButton ? 'has-fab' : ''}"><div class="scroll">${body}</div>${footerContent ? `<div class="foot">${hasFloatingWinnerButton ? renderWinnerButton() : ''}${footerContent}</div>` : ''}</div>`
}

// Render the desktop shell, optionally with a game sidebar and wide content.
function renderDesktopLayout(content, { side = false, wide = false } = {}) {
  const hasActiveGame = !!getCurrentGame()
  return `<div class="dk"><div class="dk-head"><img class="logo-h" src="logo/h-white.svg" alt="Brainway"><span class="grow"></span>${renderToolButtons(!!(hasActiveGame && side))}
 <button class="btn ghost sm" data-a="rules">${renderIcon('book')}How to play</button>${hasActiveGame && side ? `<button class="btn outline sm" data-a="menu">${renderIcon('menu')}Menu</button>` : `<button class="btn outline sm" data-a="go" data-s="home">Home</button>`}</div>
 <div class="dk-body">${side ? renderGameSidebar() : ''}<div class="dk-main"><div class="dk-col ${wide ? 'wide' : ''}">${content}</div></div></div>${isGameScreen() ? renderWinnerButton(gameState.screen === 'die' ? getCurrentPlayer() : '') : ''}</div>`
}

// Render the desktop sidebar with player turns, streaks, and remaining cards.
function renderGameSidebar() {
  const currentGame = getCurrentGame()
  return `<aside class="dk-side"><span class="label muted">Round ${currentGame.round}</span>${gameState.players
    .map((playerName, playerIndex) => {
      const isCurrentPlayer = playerIndex === currentGame.turn
      return `<div class="tp ${isCurrentPlayer ? 'on' : ''}"><span class="num ${isCurrentPlayer ? 'on' : ''}">${playerIndex + 1}</span><span class="grow ${isCurrentPlayer ? 'label' : ''}" style="font-size:14px">${escapeHtml(playerName)}</span>${(currentGame.streak || {})[playerName] >= 2 ? `<span class="streak sm">${renderIcon('flame')}${currentGame.streak[playerName]}</span>` : ''}${isCurrentPlayer ? '<span class="badge default">Playing</span>' : ''}</div>`
    })
    .join('')}
 <span class="grow"></span><div class="card" style="gap:8px"><span class="label muted">Cards left</span>${COLORS.map((color) => `<div class="row small">${renderColourSwatch(color.id)}<span class="grow">${escapeHtml(themeById(gameState.map[color.id]).name)}</span><span class="muted">${getCardsRemaining(color.id)}</span></div>`).join('')}</div></aside>`
}

// ---------- Dice markup and orientation
const DIE_PIP_POSITIONS = {
  1: [5],
  2: [3, 7],
  3: [3, 5, 7],
  4: [1, 3, 7, 9],
  5: [1, 3, 5, 7, 9],
  6: [1, 3, 4, 6, 7, 9],
}
const DIE_FACE_ROTATIONS = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] }
let dieRotation = { x: -25, y: 35 }

// Calculate the cube rotation that brings the selected number to the front.
const getDieRotation = (dieValue, spinCount) => ({
  x: 360 * (spinCount + 2) + DIE_FACE_ROTATIONS[dieValue][0],
  y: 360 * (spinCount + 1) + DIE_FACE_ROTATIONS[dieValue][1],
})

let dieSpinCount = 0

// Render the pips on one face of the die.
function renderDieFace(dieValue) {
  let pipMarkup = ''
  for (let pipPosition = 1; pipPosition <= 9; pipPosition++) {
    pipMarkup += DIE_PIP_POSITIONS[dieValue].includes(pipPosition)
      ? `<i style="grid-area:${Math.ceil(pipPosition / 3)}/${((pipPosition - 1) % 3) + 1}"></i>`
      : ''
  }
  return `<div class="core f${dieValue}"></div><div class="face f${dieValue}">${pipMarkup}</div>`
}

// Render the animated die and its six faces.
function renderAnimatedDie({
  state: animationState = 'idle',
  size: dieSize = '',
  value: dieValue = null,
  tappable: isTappable = false,
} = {}) {
  const rotation = dieValue ? getDieRotation(dieValue, dieSpinCount) : dieRotation
  const elementTag = isTappable ? 'button' : 'div'
  return `<div class="dice-wrap ${animationState} ${dieSize}" id="diceWrap"><${elementTag} class="dice-scene" ${isTappable ? 'data-a="roll" aria-label="Roll the die"' : 'aria-hidden="true"'}><div class="dice-tilt"><div class="dice-hop"><div class="cube" id="cube" style="transform:rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)">${[
    1, 2, 3, 4, 5, 6,
  ]
    .map((faceValue) => {
      const faceMarkup = renderDieFace(faceValue)
      return dieValue && !gameState.animDie && faceValue === dieValue
        ? faceMarkup.replace('class="face', 'class="face hit')
        : faceMarkup
    })
    .join('')}</div></div></div><span class="dice-shadow"></span></${elementTag}></div>`
}
