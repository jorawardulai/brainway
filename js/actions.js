// Delegate clicks from rendered buttons so handlers survive full-screen rerenders.
applicationRoot.addEventListener('click', (event) => {
  const actionElement = event.target.closest('[data-a]')
  if (!actionElement || !applicationRoot.contains(actionElement)) return
  const action = actionElement.dataset.a
  const actionData = actionElement.dataset
  if (action === 'closeBg') {
    if (event.target === actionElement) {
      gameState.overlay = null
      renderApp()
    }
    return
  }
  const currentGame = getCurrentGame()
  switch (action) {
    // Navigation and player setup.
    case 'go':
      if (actionData.s === 'library') libraryReturnScreen = gameState.screen
      navigateToScreen(actionData.s)
      break
    case 'back':
      navigateToScreen('home')
      break
    case 'home':
      navigateToScreen('home')
      break
    case 'toPlayers':
      navigateToScreen('players')
      break
    case 'toThemes':
      navigateToScreen(isDesktopLayout() ? 'players' : 'themes')
      break
    case 'toResults':
      navigateToScreen('results')
      break
    case 'toLibrary':
      libraryReturnScreen = gameState.screen
      navigateToScreen('library')
      break
    case 'addp':
      if (gameState.players.length < MAX_PLAYERS) {
        gameState.players.push('')
        renderApp()
        const playerNameInput = document.getElementById('pname' + (gameState.players.length - 1))
        if (playerNameInput) playerNameInput.focus()
      }
      break
    case 'rm':
      if (gameState.players.length > 2) {
        gameState.players.splice(+actionData.i, 1)
        renderApp()
      }
      break
    case 'up':
    case 'down': {
      const playerIndex = +actionData.i
      const targetIndex = action === 'up' ? playerIndex - 1 : playerIndex + 1
      ;[gameState.players[playerIndex], gameState.players[targetIndex]] = [
        gameState.players[targetIndex],
        gameState.players[playerIndex],
      ]
      renderApp()
      break
    }
    case 'shufflep':
      gameState.players = shuffleArray(gameState.players)
      showToast('Turn order shuffled')
      break
    case 'togglePhysicalDie':
      gameState.physicalDie = !gameState.physicalDie
      renderApp()
      break
    // Theme selection.
    case 'pick':
      gameState.pickerColor = actionData.c
      gameState.pickerChoice = gameState.map[actionData.c] || null
      gameState.pickerQuery = ''
      gameState.overlay = 'picker'
      renderApp()
      break
    case 'choose':
      gameState.pickerChoice = actionData.t
      renderApp()
      break
    case 'usePick':
      gameState.map[gameState.pickerColor] = gameState.pickerChoice
      gameState.overlay = null
      renderApp()
      break
    case 'close':
      gameState.overlay = null
      renderApp()
      break
    // Starting-square setup and game start.
    case 'toStart':
      gameState.players = gameState.players.map((playerName) => playerName.trim())
      gameState.starts = {}
      gameState.startJust = null
      gameState.startPhase = 'roll'
      navigateToScreen('start')
      break
    case 'rollStart': {
      if (gameState.animDie) break
      const playerName = gameState.players.find((name) => !gameState.starts[name])
      if (!playerName) break
      const dieValue = gameState.physicalDie ? Number(actionData.v) : 1 + randomInt(6)
      if (!Number.isInteger(dieValue) || dieValue < 1 || dieValue > 6) break
      gameState.starts[playerName] = dieValue
      gameState.startJust = playerName
      if (gameState.physicalDie) {
        renderApp()
        break
      }
      gameState.animDie = true
      renderApp()
      animateDieRoll(dieValue, () => {
        renderApp()
        const diceWrapper = document.getElementById('diceWrap')
        if (diceWrapper) diceWrapper.classList.add('land')
        playSoundEffect('tap')
      })
      break
    }
    case 'toPlace':
      gameState.startPhase = 'place'
      navigateToScreen('start')
      break
    case 'rerollAll':
      gameState.starts = {}
      gameState.startJust = null
      gameState.startPhase = 'roll'
      renderApp()
      break
    case 'declare':
      gameState.winner = actionData.p || null
      gameState.overlay = 'winner'
      renderApp()
      break
    case 'startGame':
      initializeGame()
      undoHistory = []
      keepScreenAwake(true)
      navigateToScreen('turn')
      break
    // Turns, answers, and movement.
    case 'colour':
      saveUndoSnapshot()
      playSoundEffect('deal', 10)
      drawQuestion(actionData.c)
      gameState.dealNow = true
      navigateToScreen('question')
      if (currentGame.card.type === 'word') {
        const answerInput = document.getElementById('wordIn')
        if (answerInput) answerInput.focus()
      }
      break
    case 'freeSquare':
      saveUndoSnapshot()
      navigateToScreen('free')
      break
    case 'unColour':
      saveUndoSnapshot()
      currentGame.card = null
      navigateToScreen('turn')
      break
    case 'skip':
      saveUndoSnapshot()
      showToast(getCurrentPlayer() + ' skips this turn')
      advanceToNextPlayer()
      renderApp()
      break
    case 'sel':
      if (!currentGame.checked) {
        currentGame.sel = +actionData.i
        renderApp()
      }
      break
    case 'check':
      saveUndoSnapshot()
      checkAnswer()
      gameState.flipNow = true
      navigateToScreen('feedback')
      playSoundEffect('flip')
      if (currentGame.correct)
        setTimeout(() => playSoundEffect(currentGame.lastStreak >= 3 ? 'streak' : 'right', [30]), 180)
      else setTimeout(() => playSoundEffect('wrong', [70, 50, 70]), 180)
      break
    case 'roll':
      if (gameState.physicalDie) break
      saveUndoSnapshot()
      rollVirtualDie()
      break
    case 'rollValue': {
      const dieValue = Number(actionData.v)
      if (!gameState.physicalDie || !Number.isInteger(dieValue) || dieValue < 1 || dieValue > 6) break
      saveUndoSnapshot()
      currentGame.die = dieValue
      gameState.animDie = false
      gameState.screen = 'die'
      renderApp()
      break
    }
    case 'next':
      saveUndoSnapshot()
      advanceToNextPlayer()
      navigateToScreen('turn')
      playSoundEffect('pop')
      break
    case 'undo':
      undoLastAction()
      break
    case 'typo':
      saveUndoSnapshot()
      acceptAnswerTypo()
      renderApp()
      playSoundEffect('right', [30])
      break
    // Preferences, dialogs, and game completion.
    case 'mute':
      isMuted = !isMuted
      try {
        localStorage.setItem('bw-muted', isMuted ? '1' : '0')
      } catch (storageError) {}
      if (!isMuted) playSoundEffect('tap')
      renderApp()
      break
    case 'fs':
      toggleFullscreen()
      break
    case 'confetti':
      showConfetti()
      playSoundEffect('win')
      break
    case 'tuto':
      gameState.tutoStep = 0
      gameState.overlay = 'tuto'
      renderApp()
      break
    case 'tutoNext':
      gameState.tutoStep++
      renderApp()
      break
    case 'tutoPrev':
      gameState.tutoStep--
      renderApp()
      break
    case 'tutoEnd':
      try {
        localStorage.setItem('bw-tuto', '1')
      } catch (storageError) {}
      gameState.overlay = null
      renderApp()
      break
    case 'resume': {
      const savedGame = loadSavedGame()
      if (savedGame) {
        gameState = { ...createInitialState(), ...savedGame.S }
        dieRotation = savedGame.ROT || dieRotation
        dieSpinCount = savedGame.SPINS || 0
        undoHistory = []
        keepScreenAwake(true)
        navigateToScreen(gameState.screen === 'die' ? 'turn' : gameState.screen)
        showToast('Welcome back! Round ' + getCurrentGame().round)
      }
      break
    }
    case 'discard':
      clearSavedGame()
      renderApp()
      break
    case 'menu':
      gameState.overlay = 'menu'
      gameState.menuOrder = false
      gameState.confirmQuit = false
      renderApp()
      break
    case 'rules':
      gameState.overlay = 'rules'
      renderApp()
      break
    case 'squares':
      gameState.overlay = 'squares'
      renderApp()
      break
    case 'toggleOrder':
      gameState.menuOrder = !gameState.menuOrder
      renderApp()
      break
    case 'mup':
    case 'mdown': {
      const playerIndex = +actionData.i
      const targetIndex = action === 'mup' ? playerIndex - 1 : playerIndex + 1
      const currentPlayerName = getCurrentPlayer()
      ;[gameState.players[playerIndex], gameState.players[targetIndex]] = [
        gameState.players[targetIndex],
        gameState.players[playerIndex],
      ]
      currentGame.turn = gameState.players.indexOf(currentPlayerName)
      renderApp()
      break
    }
    case 'winner':
      gameState.winner = actionData.p
      renderApp()
      break
    case 'endGame':
      clearSavedGame()
      undoHistory = []
      gameState.confettiNow = true
      navigateToScreen('results')
      playSoundEffect('win', [60, 40, 120])
      break
    case 'askQuit':
      gameState.confirmQuit = true
      renderApp()
      break
    case 'noQuit':
      gameState.confirmQuit = false
      renderApp()
      break
    case 'quit':
      gameState.confirmQuit = false
      clearSavedGame()
      undoHistory = []
      gameState.game = null
      navigateToScreen('home')
      break
    case 'again':
      clearSavedGame()
      undoHistory = []
      gameState.starts = {}
      gameState.startJust = null
      gameState.startPhase = 'roll'
      gameState.game = null
      gameState.winner = null
      navigateToScreen('start')
      break
    case 'rf':
      gameState.reviewFilter = actionData.p
      renderApp()
      break
    case 'cat':
      gameState.libCat = actionData.c
      renderApp()
      break
    case 'preview':
      gameState.preview = actionData.t
      gameState.overlay = 'preview'
      renderApp()
      break
  }
})
// Keep form values in state without rebinding handlers after each render.
applicationRoot.addEventListener('input', (event) => {
  const input = event.target
  if (input.id === 'wordIn') {
    getCurrentGame().typed = input.value
    const checkButton = applicationRoot.querySelector('[data-a="check"]')
    if (checkButton) {
      checkButton.disabled = !canSubmitAnswer()
      checkButton.innerHTML = getCheckAnswerLabel()
    }
    return
  }
  if (input.matches('.prow input')) {
    gameState.players[+input.dataset.i] = input.value
    const continueButton = applicationRoot.querySelector(
      '[data-a="go"][data-s="themes"],[data-a="toStart"]',
    )
    if (continueButton && !isDesktopLayout()) continueButton.disabled = !arePlayersValid()
    return
  }
  if (input.id === 'libq') {
    gameState.libQuery = input.value
    renderApp()
  }
  if (input.id === 'pq') {
    gameState.pickerQuery = input.value
    renderApp()
  }
})
// Allow Enter to submit a typed answer when it is ready.
applicationRoot.addEventListener('keydown', (event) => {
  if (event.target.id === 'wordIn' && event.key === 'Enter' && canSubmitAnswer()) {
    event.preventDefault()
    applicationRoot.querySelector('[data-a="check"]').click()
  }
})
// Commit player-name edits after the input control loses focus.
applicationRoot.addEventListener('change', (event) => {
  if (event.target.matches('.prow input')) renderApp()
})
// Die rolls, animation, and draggable player ordering.
// Copy text to the clipboard when browser permissions allow it.
async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch (e) {
    return false
  }
}
// Roll the in-app die and display its animation.
function rollVirtualDie() {
  const currentGame = getCurrentGame()
  currentGame.die = 1 + randomInt(6)
  gameState.screen = 'die'
  gameState.animDie = true
  renderApp()
  animateDieRoll(currentGame.die)
}
// Animate a die to its target face, then run any completion callback.
function animateDieRoll(dieValue, onRollComplete) {
  playSoundEffect('roll', [15, 60, 15, 90, 10])
  const cubeElement = document.getElementById('cube')
  const diceWrapper = document.getElementById('diceWrap')
  const targetRotation = (++dieSpinCount, getDieRotation(dieValue, dieSpinCount))
  const finishRoll = () => {
    gameState.animDie = false
    dieRotation = targetRotation
    if (onRollComplete) return onRollComplete()
    applicationRoot
      .querySelectorAll('.result.pending')
      .forEach((resultElement) => resultElement.classList.remove('pending'))
    if (diceWrapper) {
      diceWrapper.classList.remove('rolling')
      diceWrapper.classList.add('land')
    }
    const landedFace = cubeElement && cubeElement.querySelector('.face.f' + dieValue)
    if (landedFace) landedFace.classList.add('hit')
  }
  if (!cubeElement || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    cubeElement &&
      (cubeElement.style.transform = `rotateX(${targetRotation.x}deg) rotateY(${targetRotation.y}deg)`)
    finishRoll()
    return
  }
  cubeElement.getBoundingClientRect()
  requestAnimationFrame(() => {
    cubeElement.style.transform = `rotateX(${targetRotation.x}deg) rotateY(${targetRotation.y}deg)`
  })
  setTimeout(finishRoll, 1280)
}
// Add drag-and-drop ordering to the player setup list.
function bindPlayerReordering() {
  const playerList = document.getElementById('plist')
  if (!playerList) return
  let draggedPlayerIndex = null
  playerList.querySelectorAll('.prow').forEach((playerRow) => {
    playerRow.addEventListener('dragstart', (event) => {
      draggedPlayerIndex = +playerRow.dataset.i
      playerRow.classList.add('dragging')
      event.dataTransfer.effectAllowed = 'move'
    })
    playerRow.addEventListener('dragend', () => playerRow.classList.remove('dragging'))
    playerRow.addEventListener('dragover', (event) => {
      event.preventDefault()
      playerRow.classList.add('over')
    })
    playerRow.addEventListener('dragleave', () => playerRow.classList.remove('over'))
    playerRow.addEventListener('drop', (event) => {
      event.preventDefault()
      const dropTargetIndex = +playerRow.dataset.i
      if (draggedPlayerIndex !== null && draggedPlayerIndex !== dropTargetIndex) {
        const [draggedPlayerName] = gameState.players.splice(draggedPlayerIndex, 1)
        gameState.players.splice(dropTargetIndex, 0, draggedPlayerName)
        renderApp()
      }
    })
  })
}
// Re-render when the app changes between mobile and desktop layouts.
let lastKnownDesktopMode = null
new ResizeObserver(() => {
  const isDesktop = isDesktopLayout()
  if (isDesktop !== lastKnownDesktopMode) {
    lastKnownDesktopMode = isDesktop
    renderApp()
  }
}).observe(applicationRoot)
