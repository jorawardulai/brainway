// ---------- Screen renderers
const SCREEN_RENDERERS = {}
let libraryReturnScreen = 'home'

// Home screen and resume prompt.
// Load a saved game only when the stored value has the expected game shape.
function loadSavedGame() {
  try {
    const savedGame = JSON.parse(localStorage.getItem('bw-save') || 'null')
    return savedGame && savedGame.S && savedGame.S.game ? savedGame : null
  } catch (e) {
    return null
  }
}
// Show the current round and player when an unfinished game can be resumed.
function renderResumeCard() {
  const savedGame = loadSavedGame()
  if (!savedGame || getCurrentGame()) return ''
  const savedGameState = savedGame.S
  const game = savedGameState.game
  const minutesSinceSave = Math.max(1, Math.round((Date.now() - savedGame.at) / 60000))
  const currentPlayerName = savedGameState.players[game.turn]
  return `<div class="resume"><div class="row"><span class="grow stack" style="gap:2px"><b>Game in progress</b><span class="small muted">Round ${game.round} · ${escapeHtml(currentPlayerName)}'s turn · ${escapeHtml(savedGameState.players.join(', '))} · saved ${minutesSinceSave < 60 ? minutesSinceSave + ' min' : Math.round(minutesSinceSave / 60) + ' h'} ago</span></span></div><div class="row"><button class="btn primary grow" data-a="resume">${renderIcon('play')}Resume</button><button class="btn outline" data-a="discard">Discard</button></div></div>`
}
// Show a miniature sample of the board's coloured squares.
const renderMiniBoardStrip = () =>
  `<div class="mstrip"><i class="c-red"></i><i class="free"></i><i class="c-green"></i><i class="c-yellow"></i><i class="c-purple"></i></div>`
// Render the home screen and its primary navigation.
SCREEN_RENDERERS.home = () => {
  const homeMarkup =   `<div class="topbar homehead"><div class="row" style="width:100%"><span class="grow"></span>${renderToolButtons(false)}</div><img class="logo-st" src="logo/stacked-white.svg" alt="Brainway"></div>${renderResumeCard()}
 <div class="stack center" style="align-items:center;gap:14px;margin:auto 0"><h1 class="h1">Learn. Answer. Move.</h1><p class="muted" style="margin:0;max-width:30ch">Learn the jobs of digital, one square at a time.</p>${renderMiniBoardStrip()}</div>`
  const homeActionsMarkup = `<button class="btn primary lg block" data-a="go" data-s="players">New game${renderIcon('arrowR')}</button><button class="btn outline lg block" data-a="go" data-s="library">${renderIcon('library')}Theme library</button><button class="btn outline lg block" data-a="tuto">${renderIcon('book')}How to play</button>`
  if (isDesktopLayout())
    return renderDesktopLayout(
      `<div class="cols" style="align-items:center;gap:48px;margin-top:40px"><div class="hero"><img src="logo/stacked-white.svg" alt="Brainway" style="width:260px"></div><div class="stack" style="gap:14px">${renderResumeCard()}<h1 class="h1" style="font-size:40px">Learn. Answer. Move.</h1><p class="muted" style="margin:0 0 8px;font-size:16px">Learn the jobs of digital, one square at a time. Pick your themes, draw question cards and roll the die.</p>${homeActionsMarkup}</div></div>`,
      { wide: true },
    )
  return renderMobileLayout(homeMarkup, homeActionsMarkup)
}

// Render editable player names and turn-order controls.
function renderPlayersSetup() {
  const playerCount = gameState.players.length
  return `<div class="stack" id="plist">${gameState.players.map((playerName, playerIndex) => `<div class="prow" draggable="true" data-i="${playerIndex}"><span class="grip" title="Drag to reorder">${renderIcon('grip')}</span><span class="num">${playerIndex + 1}</span><input aria-label="Player ${playerIndex + 1} name" id="pname${playerIndex}" value="${escapeHtml(playerName)}" placeholder="Player name" data-i="${playerIndex}" maxlength="16"><button class="iconbtn" data-a="up" data-i="${playerIndex}" aria-label="Move up" ${playerIndex === 0 ? 'disabled' : ''}>${renderIcon('chevU')}</button><button class="iconbtn" data-a="down" data-i="${playerIndex}" aria-label="Move down" ${playerIndex === playerCount - 1 ? 'disabled' : ''}>${renderIcon('chevD')}</button><button class="iconbtn" data-a="rm" data-i="${playerIndex}" aria-label="Remove" ${playerCount <= 2 ? 'disabled' : ''}>${renderIcon('x')}</button></div>`).join('')}
 ${playerCount < MAX_PLAYERS ? `<button class="btn outline block" data-a="addp">${renderIcon('plus')}Add player</button>` : ''}</div>
 <button class="btn secondary block" data-a="shufflep">${renderIcon('shuffle')}Shuffle order</button><p class="small muted center" style="margin:0">2 to ${MAX_PLAYERS} players. Highest starting roll goes first; ties follow turn order.</p>
 <button class="list-item physical-die-option ${gameState.physicalDie ? 'checked' : ''}" data-a="togglePhysicalDie" role="checkbox" aria-checked="${gameState.physicalDie}"><span class="physical-checkbox" aria-hidden="true">${gameState.physicalDie ? renderIcon('check') : ''}</span><span class="grow stack" style="gap:2px;text-align:left"><b class="label" style="font-size:16px">Use a physical die</b><span class="small muted">Enter each roll from 1 to 6 instead of using the app's die.</span></span></button>`
}
// Render one selectable theme slot for each board colour.
function renderThemesSetup() {
  return `<div class="stack">${COLORS.map((color) => {
    const selectedTheme = themeById(gameState.map[color.id])
    return `<button class="slot ${selectedTheme ? '' : 'empty'}" data-a="pick" data-c="${color.id}">${renderColourSwatch(color.id, 'lg')}<span class="grow stack" style="gap:0"><span class="small muted">${color.name}</span><span class="label" style="font-size:14px;${selectedTheme ? '' : 'color:var(--muted-fg)'}">${selectedTheme ? escapeHtml(selectedTheme.name) : 'No theme yet'}</span></span><span class="small muted">${selectedTheme ? 'Change' : 'Choose'}</span>${renderIcon('chevR')}</button>`
  }).join('')}</div>`
}
// Check that every player has a name and that at least two players are present.
const arePlayersValid = () =>
  gameState.players.filter((playerName) => playerName.trim()).length === gameState.players.length &&
  gameState.players.length >= 2
// Count board colours that do not yet have a selected theme.
const countMissingThemes = () =>
  COLORS.filter((color) => !themeById(gameState.map[color.id])).length
// Player order and theme selection before a new game.
SCREEN_RENDERERS.players = () => {
  if (isDesktopLayout()) {
    const missingThemeCount = countMissingThemes()
    return renderDesktopLayout(
      `<div class="stack" style="gap:4px"><h1 class="h1">New game</h1><p class="muted" style="margin:0">Add the players in turn order, then give each board colour a theme.</p></div>
 <div class="cols"><div class="card" style="padding:20px"><h2 class="h2">1. Players & turn order</h2>${renderPlayersSetup()}</div><div class="card" style="padding:20px"><h2 class="h2">2. One theme per colour</h2>${renderThemesSetup()}<button class="btn ghost" data-a="go" data-s="library">${renderIcon('library')}Browse the theme library</button></div></div>
 <div class="row" style="justify-content:flex-end"><button class="btn primary lg" data-a="toStart" ${arePlayersValid() && !missingThemeCount ? '' : 'disabled'}>${missingThemeCount ? `Choose ${missingThemeCount} more theme${missingThemeCount > 1 ? 's' : ''}` : 'Place the pawns'}${missingThemeCount ? '' : renderIcon('arrowR')}</button></div>`,
      { wide: true },
    )
  }
  return renderMobileLayout(
    `${renderTopBar('Back', 'Step 1 of 3')}${renderSetupProgress(1)}<div class="stack" style="gap:4px"><h1 class="h1">Who's playing?</h1><p class="muted" style="margin:0">Drag or use the arrows to set the turn order. Highest starting roll goes first; ties follow turn order.</p></div>${renderPlayersSetup()}`,
    `<button class="btn primary lg block" data-a="go" data-s="themes" ${arePlayersValid() ? '' : 'disabled'}>Choose themes${renderIcon('arrowR')}</button>`,
  )
}
// Render the theme-selection step on narrow screens.
SCREEN_RENDERERS.themes = () => {
  if (isDesktopLayout()) return SCREEN_RENDERERS.players()
  const missingThemeCount = countMissingThemes()
  return renderMobileLayout(
    `${renderTopBar('Back', 'Step 2 of 3', 'toPlayers')}${renderSetupProgress(2)}<div class="stack" style="gap:4px"><h1 class="h1">Pick 4 themes</h1><p class="muted" style="margin:0">Each colour on the board gets one theme of question cards.</p></div>${renderThemesSetup()}`,
    `<button class="btn primary lg block" data-a="toStart" ${missingThemeCount ? 'disabled' : ''}>${missingThemeCount ? `${4 - missingThemeCount} of 4 themes chosen` : 'Place the pawns' + renderIcon('arrowR')}</button>`,
  )
}
// Render buttons for entering the result of a physical die roll.
const physicalRollPicker = (prompt = 'Roll your physical die, then choose the result.', actionName = 'rollValue') =>
  `<div class="physical-roll"><p class="small muted center">${prompt}</p><div class="roll-values">${[1, 2, 3, 4, 5, 6].map((dieValue) => `<button class="btn outline" data-a="${actionName}" data-v="${dieValue}" aria-label="Physical die result: ${dieValue}">${dieValue}</button>`).join('')}</div></div>`
// Render a physical die value in the same display style as the virtual die.
const physicalDieResult = (value, label = 'Physical die result') =>
  `<div class="physical-result"><span class="small muted">${label}</span><b>${value}</b></div>`
// Starting-square rolls and the pawn-placement screen.
// List each player's starting square and indicate whose roll is next.
function renderStartingPlayerRows() {
  const nextPlayerIndex = gameState.players.findIndex((playerName) => !gameState.starts[playerName])
  return `<div class="stack">${gameState.players
    .map((playerName, playerIndex) => {
      const startingSquare = gameState.starts[playerName]
      const isRolling = gameState.animDie && gameState.startJust === playerName
      const isNextToRoll = playerIndex === nextPlayerIndex && !gameState.animDie
      return `<div class="srow ${isNextToRoll || isRolling ? 'on' : ''}"><span class="num ${isNextToRoll || isRolling ? 'on' : ''}">${playerIndex + 1}</span><span class="grow">${escapeHtml(playerName)}</span>${isRolling ? '<span class="badge outline">Rolling…</span>' : startingSquare ? `<span class="small muted">Square</span><span class="sqn">${startingSquare}</span>` : isNextToRoll ? '<span class="badge default">Rolls now</span>' : '<span class="small muted">Waiting</span>'}</div>`
    })
    .join('')}</div>`
}
// Render the six starting squares with any assigned players.
function renderStartingSquares() {
  return `<div class="track6">${[1, 2, 3, 4, 5, 6]
    .map((squareNumber) => {
      const playersOnSquare = gameState.players.filter(
        (playerName) => gameState.starts[playerName] === squareNumber,
      )
      return `<div class="sq ${playersOnSquare.length ? 'on' : ''}"><b>${squareNumber}</b><div class="pawns">${playersOnSquare.map((playerName) => `<span class="pname">${escapeHtml(playerName)}</span>`).join('')}</div></div>`
    })
    .join('')}</div>`
}
// Summarize the selected themes for the current game setup.
const renderGameSummary = () =>
  `<div class="card mutedbg"><span class="label muted">Your game</span>${COLORS.map((color) => `<div class="row">${renderColourSwatch(color.id)}${escapeHtml(themeById(gameState.map[color.id]).name)}</div>`).join('')}</div>`
// Render starting-square rolls or the pawn-placement screen.
SCREEN_RENDERERS.start = () => {
  const playerNames = gameState.players
  const nextPlayerIndex = playerNames.findIndex((playerName) => !gameState.starts[playerName])
  const haveAllPlayersRolled = nextPlayerIndex < 0
  const lastPlayerToRoll = gameState.startJust
  const isAnimatingDie = gameState.animDie
  const isDesktop = isDesktopLayout()
  if (haveAllPlayersRolled && gameState.startPhase === 'place' && !isAnimatingDie) {
    return renderPawnPlacement()
  }
  const completedRollCount =
    playerNames.filter((playerName) => gameState.starts[playerName]).length -
    (isAnimatingDie ? 1 : 0)
  const progressLabel = `<span class="label muted">Starting squares · ${Math.min(completedRollCount + 1, playerNames.length)} of ${playerNames.length}</span>`
  let statusMarkup
  let actionButtonMarkup
  if (isAnimatingDie) {
    statusMarkup = `<h1 class="h1">${escapeHtml(lastPlayerToRoll)} rolls…</h1><p class="muted" style="margin:0">&nbsp;</p>`
    actionButtonMarkup = `<button class="btn primary lg block" disabled>${renderIcon('dice')}Rolling…</button>`
  } else if (lastPlayerToRoll) {
    const startingSquare = gameState.starts[lastPlayerToRoll]
    statusMarkup = `<h1 class="h1">${escapeHtml(lastPlayerToRoll)} starts on square ${startingSquare}</h1><p class="muted" style="margin:0">${haveAllPlayersRolled ? 'Everyone has rolled!' : `Now pass the die to ${escapeHtml(playerNames[nextPlayerIndex])}.`}</p>`
    actionButtonMarkup = haveAllPlayersRolled
      ? `<button class="btn primary lg block" data-a="toPlace">Place the pawns${renderIcon('arrowR')}</button>`
      : gameState.physicalDie
        ? physicalRollPicker(
            `Pass the physical die to ${escapeHtml(playerNames[nextPlayerIndex])}, then choose the result.`,
            'rollStart',
          )
        : `<button class="btn primary lg block" data-a="rollStart">${renderIcon('dice')}${escapeHtml(playerNames[nextPlayerIndex])}, roll the die</button>`
  } else {
    statusMarkup = `<h1 class="h1">${escapeHtml(playerNames[nextPlayerIndex])}, ${gameState.physicalDie ? 'roll your physical die' : 'roll the die'}</h1><p class="muted" style="margin:0">The number you get is your starting square.</p>`
    actionButtonMarkup = gameState.physicalDie
      ? physicalRollPicker('Roll your physical die, then choose the starting square.', 'rollStart')
      : `<button class="btn primary lg block" data-a="rollStart">${renderIcon('dice')}Roll the die</button>`
  }
  const dieMarkup = gameState.physicalDie
    ? lastPlayerToRoll
      ? physicalDieResult(gameState.starts[lastPlayerToRoll], 'Starting square')
      : ''
    : renderAnimatedDie({
        state: isAnimatingDie ? 'rolling' : lastPlayerToRoll ? '' : 'idle',
        size: isDesktop ? 'xl' : '',
        value: isAnimatingDie || !lastPlayerToRoll ? null : gameState.starts[lastPlayerToRoll],
        tappable: !isAnimatingDie && !haveAllPlayersRolled,
      })
  const headingMarkup = `<div class="stack" style="gap:4px"><h1 class="h1">Starting squares</h1><p class="muted" style="margin:0">One roll each, in turn order. Then everyone puts their pawn on the board.</p></div>`
  if (isDesktop)
    return renderDesktopLayout(
      `${headingMarkup}<div class="cols r"><div class="card rollcard" style="padding:28px">${progressLabel}${dieMarkup}${statusMarkup}<div style="width:min(100%,360px)">${actionButtonMarkup}</div></div><div class="stack">${renderStartingPlayerRows()}${renderGameSummary()}</div></div><div><button class="btn outline" data-a="go" data-s="players">${renderIcon('chevL')}Back</button></div>`,
      { wide: true },
    )
  return renderMobileLayout(
    `${renderTopBar('Back', 'Step 3 of 3', 'toThemes')}${renderSetupProgress(3)}<div class="stack rollcard" style="gap:6px">${progressLabel}${dieMarkup}${statusMarkup}</div>${renderStartingPlayerRows()}`,
    actionButtonMarkup,
  )
}
// Show each starting square before the player confirms the board setup.
function renderPawnPlacement() {
  const playerNames = gameState.players
  const isDesktop = isDesktopLayout()
  const headingMarkup = `<div class="stack" style="gap:4px"><h1 class="h1">Move your pawns</h1><p class="muted" style="margin:0">Put each pawn on its square of the board. Pawns can share a square.</p></div>`
  const playerPlacements = `<div class="stack">${playerNames.map((playerName, playerIndex) => `<div class="srow"><span class="num">${playerIndex + 1}</span><span class="grow">${escapeHtml(playerName)}</span><span class="small muted">${renderIcon('arrowR')}</span><span class="small muted">Square</span><span class="sqn">${gameState.starts[playerName]}</span></div>`).join('')}</div>`
  const startingPlayerIndex = getStartingPlayerIndex()
  const turnOrder = [
    ...playerNames.slice(startingPlayerIndex),
    ...playerNames.slice(0, startingPlayerIndex),
  ]
  const turnOrderNote = `<div class="callout">${renderIcon('info')}<span class="small muted">${escapeHtml(turnOrder[0])} plays first, then ${turnOrder.slice(1).map(escapeHtml).join(', then ')}.</span></div>`
  const startGameButton = `<button class="btn primary lg ${isDesktop ? '' : 'block'}" data-a="startGame">${renderIcon('check')}Pawns are on the board · Start${renderIcon('arrowR')}</button>`
  const rerollButton = `<button class="btn ghost ${isDesktop ? '' : 'block'}" data-a="rerollAll">${renderIcon('rotate')}Roll again for everyone</button>`
  if (isDesktop)
    return renderDesktopLayout(
      `${headingMarkup}<div class="cols r"><div class="card" style="padding:24px;gap:16px"><span class="label muted">The first squares of the board</span>${renderStartingSquares()}${playerPlacements}</div><div class="stack">${turnOrderNote}${renderGameSummary()}</div></div><div class="row" style="justify-content:space-between">${rerollButton}${startGameButton}</div>`,
      { wide: true },
    )
  return renderMobileLayout(
    `${renderTopBar('Back', 'Step 3 of 3', 'toThemes')}${renderSetupProgress(3)}${headingMarkup}${renderStartingSquares()}${playerPlacements}${turnOrderNote}`,
    `${startGameButton}${rerollButton}`,
  )
}

// Turn, question, answer feedback, and die-roll screens.
SCREEN_RENDERERS.turn = () => {
  const colorTiles = COLORS.map(
    (color) =>
      `<button class="tile c-${color.id}" data-a="colour" data-c="${color.id}"><span class="tl"><b>${color.name}</b><span>${escapeHtml(themeById(gameState.map[color.id]).name)}</span></span></button>`,
  ).join('')
  const whiteTile = `<button class="tile free-tile" data-a="freeSquare"><span class="tl"><b>White square</b><span>No question · roll the die</span></span></button>`
  const turnHeading = `<div class="turnhead"><div class="stack" style="gap:0"><span class="lbl2">Your turn</span><h1 class="h1">${escapeHtml(getCurrentPlayer())}</h1></div><button class="iconbtn help-btn" data-a="squares" aria-label="Board squares help">?</button></div>`
  if (isDesktopLayout())
    return renderDesktopLayout(
      `${turnHeading}<b class="q-label">Which square are you on?</b><div class="tiles5">${colorTiles}${whiteTile}</div><div><button class="btn outline" data-a="skip">${renderIcon('skip')}Skip this turn</button></div>`,
      { side: true },
    )
  return renderMobileLayout(
    `${renderGameHeader()}${renderPlayerStrip()}${turnHeading}<b class="q-label">Which square are you on?</b><div class="grid2">${colorTiles}${whiteTile}</div>`,
    `<button class="btn outline lg block" data-a="skip">${renderIcon('skip')}Skip this turn</button>`,
  )
}
// Render movement instructions for a free-square turn.
SCREEN_RENDERERS.free = () => {
  const turnHeading = `<div class="turnhead"><div class="stack" style="gap:0"><span class="lbl2">Free white square</span><h1 class="h1">${escapeHtml(getCurrentPlayer())}</h1><span class="small muted">No question on this square. Roll the die to move.</span></div></div>`
  const dieContent = gameState.physicalDie
    ? `<p class="muted center">Use your physical die to choose how far to move.</p>`
    : `${renderAnimatedDie({ state: 'idle', tappable: true })}<p class="tap-hint center" style="margin:0">Tap the die or the button to roll</p>`
  const dieMarkup = `<div class="card rollcard" style="padding:28px">${dieContent}${isDesktopLayout() && gameState.physicalDie ? physicalRollPicker() : ''}${!gameState.physicalDie ? `<button class="btn primary lg block" data-a="roll">${renderIcon('dice')}Roll the die</button>` : ''}</div>`
  if (isDesktopLayout()) return renderDesktopLayout(`${turnHeading}${dieMarkup}`, { side: true })
  return renderMobileLayout(
    `${renderGameHeader()}${renderPlayerStrip()}${turnHeading}<div class="card rollcard" style="padding:24px">${dieContent}</div>`,
    gameState.physicalDie ? physicalRollPicker() : `<button class="btn primary lg block" data-a="roll">${renderIcon('dice')}Roll the die</button>`,
  )
}
// Render multiple-choice options with selection and answer feedback states.
function renderMultipleChoiceAnswers() {
  const currentGame = getCurrentGame()
  const card = currentGame.card
  return card.answers
    .map((answerText, answerIndex) => {
      let answerClass = ''
      if (currentGame.checked) {
        if (answerIndex === card.right) answerClass = 'good'
        else if (answerIndex === currentGame.sel) answerClass = 'bad'
      } else if (answerIndex === currentGame.sel) answerClass = 'sel'
      if (currentGame.checked && !answerClass) answerClass = 'dim-ans'
      return `<button class="ans ${answerClass}" data-a="sel" data-i="${answerIndex}" ${currentGame.checked ? 'disabled' : ''} ${answerClass === 'dim-ans' ? 'style="opacity:.55"' : ''}><span class="let">${'ABCD'[answerIndex]}</span><span class="grow">${escapeHtml(answerText)}</span>${currentGame.checked && answerIndex === card.right ? `<span class="ok">${renderIcon('check')}</span>` : ''}${currentGame.checked && answerClass === 'bad' ? `<span class="ko">${renderIcon('x')}</span>` : ''}</button>`
    })
    .join('')
}
// Render a typed-answer field or its submitted answer and result.
function renderAnswers() {
  const currentGame = getCurrentGame()
  const card = currentGame.card
  if (card.type !== 'word') return renderMultipleChoiceAnswers()
  if (!currentGame.checked)
    return `<label class="input word-in"><input id="wordIn" value="${escapeHtml(currentGame.typed || '')}" placeholder="${card.kind === 'gap' ? 'Type the missing word' : 'Type the answer'}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Answer"></label><span class="small muted">Type what ${escapeHtml(getCurrentPlayer())} says. Spelling counts, capitals and accents don't.</span>`
  const isCorrect = currentGame.correct
  return `<div class="word-res ${isCorrect ? 'good' : 'bad'}"><span class="${isCorrect ? 'ok' : 'ko'}">${renderIcon(isCorrect ? 'check' : 'x', 'l')}</span><span class="grow"><span class="k">${escapeHtml(getCurrentPlayer())}'s answer</span><b>${escapeHtml(currentGame.typed || '—')}</b></span></div>${isCorrect ? '' : `<div class="word-res good"><span class="ok">${renderIcon('check', 'l')}</span><span class="grow"><span class="k">Right answer</span><b>${escapeHtml(card.answer)}</b></span></div>`}${!isCorrect ? `<button class="btn ghost sm" style="align-self:flex-start" data-a="typo">${renderIcon('check')}It was right (just a typo)</button>` : ''}`
}

// Render the question card and its flip animation when answers are revealed.
function renderQuestionCard(options = {}) {
  const currentGame = getCurrentGame()
  if (gameState.flipNow && currentGame.checked) {
    currentGame.checked = false
    const frontFace = renderQuestionCardFace({ ...options, intro: true })
    currentGame.checked = true
    return `<div class="flipbox"><div class="fl">${frontFace}${renderQuestionCardFace(options, 'back')}</div></div>`
  }
  return renderQuestionCardFace(options)
}

// Render a question according to its card kind.
function renderQuestionText(card) {
  if (card.kind === 'gap')
    return `<h2 class="qc-q">${escapeHtml(card.q).replace(/_{3,}/g, '<span class="gap"></span>')}</h2>`
  if (card.kind === 'riddle') {
    const [riddleIntroduction, riddleQuestion] = splitRiddleQuestion(card.q)
    return `<p class="riddle">${escapeHtml(riddleIntroduction)}</p>${riddleQuestion ? `<p class="riddle-ask">${escapeHtml(riddleQuestion)}</p>` : ''}`
  }
  return `<h2 class="qc-q">${escapeHtml(card.q)}</h2>`
}

// Render one face of a question card with its theme, prompt, and answer area.
function renderQuestionCardFace({ intro = true, grid = false } = {}, extraClass = '') {
  const currentGame = getCurrentGame()
  const card = currentGame.card
  const theme = themeById(card.theme)
  const dealClass = gameState.dealNow ? 'deal' : ''
  const footerText = currentGame.checked
    ? escapeHtml(card.e)
    : intro
      ? `${escapeHtml(getCurrentPlayer())} answers`
      : ''
  return `<article class="qcard c-${currentGame.colour} ${dealClass} ${extraClass}"><div class="qf-top"><span class="qf-tab">${renderThemeIcon(theme.id, 'tab-i')}${escapeHtml(theme.name)}</span><span class="qf-left">${getCardsRemaining(currentGame.colour)} left</span></div>
 <div class="qf-body"><div class="qc-body"><span class="qc-kind">${CARD_KIND_LABELS[card.kind || 'quiz']}${card.level ? ` · <span class="lvl lvl-${card.level.toLowerCase()}">${card.level}</span>` : ''}${currentGame.reshuffled ? ' · deck reshuffled' : ''}</span>${renderQuestionText(card)}</div>
 <div class="qc-ans ${grid && card.type !== 'word' ? 'grid' : ''}">${renderAnswers()}</div>
 ${footerText ? `<footer class="qc-foot">${footerText}</footer>` : ''}</div>${currentGame.checked && currentGame.correct ? '<span class="qc-stamp">RIGHT</span>' : ''}</article>`
}

// Check whether the player has selected or entered an answer.
const canSubmitAnswer = () => {
  const currentGame = getCurrentGame()
  return currentGame.card.type === 'word' ? !!(currentGame.typed || '').trim() : currentGame.sel !== null
}

// Return the appropriate label for the answer-check button.
const getCheckAnswerLabel = () =>
  canSubmitAnswer()
    ? renderIcon('check') + 'Check answer'
    : getCurrentGame().card.type === 'word'
      ? "Type the player's answer"
      : "Tap the player's answer"
// Render the current question and answer submission control.
SCREEN_RENDERERS.question = () => {
  const checkAnswerButton = `<button class="btn primary lg ${isDesktopLayout() ? '' : 'block'}" data-a="check" ${canSubmitAnswer() ? '' : 'disabled'}>${getCheckAnswerLabel()}</button>`
  if (isDesktopLayout())
    return renderDesktopLayout(
      `<div class="row"><span class="grow"></span><button class="btn ghost sm" data-a="unColour">${renderIcon('chevL')}Change colour</button></div>${renderQuestionCard({ grid: true })}<div class="row" style="justify-content:flex-end">${checkAnswerButton}</div>`,
      { side: true },
    )
  return renderMobileLayout(
    `<div class="topbar"><button class="back" data-a="unColour">${renderIcon('chevL')}Change colour</button><span class="grow"></span>${renderToolButtons()}</div>${renderQuestionCard()}`,
    checkAnswerButton,
  )
}
// Render the answer result and controls for the next move.
SCREEN_RENDERERS.feedback = () => {
  const currentGame = getCurrentGame()
  const card = currentGame.card
  const isCorrect = currentGame.correct
  const flipClass = gameState.flipNow ? 'after-flip' : ''
  const streakMarkup =
    isCorrect && currentGame.lastStreak >= 3
      ? `<span class="streak">${renderIcon('flame')}${currentGame.lastStreak} in a row!</span>`
      : ''
  const feedbackHeading = `<div class="row ${flipClass}" style="flex-wrap:wrap">${isCorrect ? `<span class="ok">${renderIcon('check', 'xl')}</span><h1 class="h1 ok">Correct!</h1>${streakMarkup}` : `<span class="ko">${renderIcon('x', 'xl')}</span><h1 class="h1 ko">Not this time</h1>`}</div>`
  const dieContent = gameState.physicalDie
    ? isCorrect
      ? physicalRollPicker()
      : `<p class="small muted center" style="margin:0">${escapeHtml(getCurrentPlayer())} stays on the same square.</p>`
    : isCorrect
      ? `${renderAnimatedDie({ state: 'idle', tappable: true })}<p class="tap-hint center" style="margin:0">Tap the die or the button to roll</p>`
      : `${renderAnimatedDie({ state: 'off' })}<p class="small muted center" style="margin:0">${escapeHtml(getCurrentPlayer())} stays on the same square.</p>`
  const nextActionButton = isCorrect
    ? gameState.physicalDie
      ? ''
      : `<button class="btn primary lg block" data-a="roll">${renderIcon('dice')}Roll the die</button>`
    : `<button class="btn primary lg block" data-a="next">Pass to ${escapeHtml(getNextPlayer())}${renderIcon('arrowR')}</button>`
  if (isDesktopLayout())
    return renderDesktopLayout(
      `<div class="cols r"><div class="stack" style="gap:16px">${feedbackHeading}${renderQuestionCard({ intro: false })}</div><div class="card" style="padding:32px;gap:16px;align-items:center;text-align:center">${dieContent}${nextActionButton}</div></div>`,
      { side: true },
    )
  const mobileActionArea = isCorrect
    ? gameState.physicalDie
      ? physicalRollPicker()
      : `<div class="foot-row">${renderAnimatedDie({ state: 'idle', size: 'sm', tappable: true })}<button class="btn primary lg" data-a="roll">Roll the die</button></div>`
    : `<div class="foot-row">${gameState.physicalDie ? '' : renderAnimatedDie({ state: 'off', size: 'sm' })}<button class="btn primary lg" data-a="next">Pass to ${escapeHtml(getNextPlayer())}${renderIcon('arrowR')}</button></div>`
  return renderMobileLayout(
    `${renderGameHeader()}${feedbackHeading}${renderQuestionCard({ intro: false })}`,
    mobileActionArea,
  )
}
// Render the die result and turn-passing controls.
SCREEN_RENDERERS.die = () => {
  const currentGame = getCurrentGame()
  const isFreeSquareRoll = !currentGame.card
  const dieResultMarkup = `${gameState.physicalDie ? physicalDieResult(currentGame.die) : renderAnimatedDie({ state: gameState.animDie ? 'rolling' : '', size: 'xl', value: gameState.animDie ? null : currentGame.die })}<div class="result ${gameState.animDie ? 'pending' : ''} stack" style="gap:6px;align-items:center"><h1 class="h1 center">Move ${currentGame.die} square${currentGame.die > 1 ? 's' : ''}</h1> </div>`
  const dieActionsMarkup = `<button class="btn primary lg block result ${gameState.animDie ? 'pending' : ''}" data-a="next">Pass to ${escapeHtml(getNextPlayer())}${renderIcon('arrowR')}</button>${gameState.physicalDie ? physicalRollPicker('Roll again with your physical die:') : `<button class="btn ghost block" data-a="roll">${renderIcon('rotate')}Roll again</button>`}`
  if (isDesktopLayout())
    return renderDesktopLayout(
      `<div class="cols r"><div class="stack" style="gap:16px">${isFreeSquareRoll ? `<div class="card"><span class="label muted">Free white square</span><p class="muted" style="margin:0">${escapeHtml(getCurrentPlayer())} rolls without answering a question.</p></div>` : `<div class="row"><span class="ok">${renderIcon('check', 'xl')}</span><h1 class="h1 ok">Correct!</h1></div>${renderQuestionCard({ intro: false })}`}</div><div class="card" style="padding:32px;gap:16px;align-items:center;text-align:center">${dieResultMarkup}${dieActionsMarkup}</div></div>`,
      { side: true },
    )
  return `<div class="screen has-fab"><div class="scroll">${renderGameHeader()}${isFreeSquareRoll ? `<div class="callout"><span class="label">Free white square</span><span class="small muted">${escapeHtml(getCurrentPlayer())} rolls without answering a question.</span></div>` : renderQuestionCard({ intro: false })}<div class="grow"></div>${dieResultMarkup}<div class="grow"></div></div><div class="foot">${gameState.animDie ? '' : renderWinnerButton(getCurrentPlayer())}${dieActionsMarkup}</div></div>`
}

// Calculate answer and theme statistics for the completed game.
function calculateGameStats() {
  const answerHistory = getCurrentGame() ? getCurrentGame().history : []
  const getAnswersMatching = (propertyName, propertyValue) =>
    answerHistory.filter((answer) => answer[propertyName] === propertyValue)
  const calculateAccuracy = (answers) =>
    answers.length
      ? Math.round((100 * answers.filter((answer) => answer.ok).length) / answers.length)
      : 0
  return {
    players: gameState.players.map((playerName) => {
      const playerAnswers = getAnswersMatching('player', playerName)
      return {
        playerName,
        answerCount: playerAnswers.length,
        accuracy: calculateAccuracy(playerAnswers),
      }
    }),
    themes: COLORS.map((color) => {
      const themeAnswers = getAnswersMatching('colour', color.id)
      return {
        colorId: color.id,
        themeName: themeById(gameState.map[color.id]).name,
        answerCount: themeAnswers.length,
        accuracy: calculateAccuracy(themeAnswers),
      }
    }),
    missed: answerHistory.filter((answer) => !answer.ok),
    total: answerHistory.length,
  }
}

// Render the final winner, player accuracy, and per-theme results.
SCREEN_RENDERERS.results = () => {
  const gameStats = calculateGameStats()
  const winnerName = gameState.winner
  const resultsHeading = `<div class="stack center" style="gap:6px;align-items:center"><button class="trophy" style="border:none" data-a="confetti" aria-label="Celebrate again">${renderIcon('trophy', 'xl')}</button><h1 class="h1">${winnerName ? escapeHtml(winnerName) + ' wins!' : 'Game over'}</h1><span class="muted">${getCurrentGame().round} round${getCurrentGame().round > 1 ? 's' : ''} · ${gameStats.total} questions · Great game, everyone.</span></div>`
  const playerStatsMarkup = `<div class="card" style="gap:12px"><span class="label muted">Right answers by player</span>${gameStats.players.map((playerStats) => `<div class="stat stack" style="gap:6px"><div class="row"><span class="grow label" style="font-size:14px">${escapeHtml(playerStats.playerName)}</span><span class="label" style="font-size:14px">${playerStats.answerCount ? playerStats.accuracy + '%' : '–'}</span></div><div class="track"><i style="width:${playerStats.accuracy}%"></i></div></div>`).join('')}</div>`
  const streaksByPlayer = getCurrentGame().best || {}
  const highestStreak = Object.entries(streaksByPlayer).sort((first, second) => second[1] - first[1])[0]
  const bestStreakMarkup =
    highestStreak && highestStreak[1] >= 2
      ? `<div class="card" style="flex-direction:row;align-items:center"><span class="streak sm" style="padding:4px 8px">${renderIcon('flame')}</span><span class="grow"><b>Best streak</b><br><span class="small muted">${escapeHtml(highestStreak[0])}, ${highestStreak[1]} right answers in a row</span></span></div>`
      : ''
  const themeStatsMarkup = `<div class="card"><span class="label muted">By theme</span>${gameStats.themes.map((themeStats) => `<div class="row">${renderColourSwatch(themeStats.colorId)}<span class="grow">${escapeHtml(themeStats.themeName)}</span><span class="label" style="font-size:14px">${themeStats.answerCount ? themeStats.accuracy + '%' : '–'}</span></div>`).join('')}</div>`
  const resultsActions = `<button class="btn primary lg block" data-a="go" data-s="review" ${gameStats.missed.length ? '' : 'disabled'}>${gameStats.missed.length ? `Review missed questions (${gameStats.missed.length})` : 'No missed questions'}</button><button class="btn outline lg block" data-a="again">${renderIcon('rotate')}Play again</button>`
  if (isDesktopLayout())
    return renderDesktopLayout(
      `<div class="row" style="gap:16px"><div class="trophy" style="margin:0;cursor:pointer" data-a="confetti">${renderIcon('trophy', 'xl')}</div><div class="grow"><h1 class="h1">${winnerName ? escapeHtml(winnerName) + ' wins!' : 'Game over'}</h1><span class="muted">${getCurrentGame().round} rounds · ${gameStats.total} questions · Great game, everyone.</span></div><button class="btn outline" data-a="go" data-s="home">Home</button><button class="btn primary" data-a="again">${renderIcon('rotate')}Play again</button></div>
  <div class="cols l"><div class="stack" style="gap:16px">${playerStatsMarkup}${bestStreakMarkup}${themeStatsMarkup}</div><div class="card" style="padding:20px">${renderMissedQuestionReview(true)}</div></div>`,
      { wide: true },
    )
  return renderMobileLayout(
    `${renderTopBar('Home', '', 'home')}${resultsHeading}${playerStatsMarkup}${bestStreakMarkup}${themeStatsMarkup}`,
    resultsActions,
  )
}

// Filter and render incorrectly answered questions for review.
function renderMissedQuestionReview(isDesktop) {
  const gameStats = calculateGameStats()
  const selectedFilter = gameState.reviewFilter
  const missedAnswers = gameStats.missed.filter(
    (answer) => selectedFilter === 'All' || answer.player === selectedFilter,
  )
  return `<div class="row" style="flex-wrap:wrap">${isDesktop ? `<h2 class="h2 grow">Missed questions (${gameStats.missed.length})</h2>` : ''}<div class="strip">${['All', ...gameState.players].map((playerName) => `<button class="badge ${playerName === selectedFilter ? 'default' : 'outline'}" data-a="rf" data-p="${escapeHtml(playerName)}">${escapeHtml(playerName)}</button>`).join('')}</div></div>
 ${missedAnswers.length ? missedAnswers.map((answer) => `<div class="card" style="gap:8px"><div class="row small">${renderColourSwatch(answer.colour)}<span class="grow muted">${escapeHtml(themeById(answer.theme).name)}</span><span class="muted">Missed by ${escapeHtml(answer.player)}</span></div><b>${escapeHtml(answer.q)}</b><div class="callout success"><span class="ok">${renderIcon('check')}</span><div class="stack" style="gap:2px"><span class="t">${escapeHtml(answer.a)}</span><span>${escapeHtml(answer.e)}</span></div></div></div>`).join('') : `<p class="muted center">Nothing to review here. Well done!</p>`}`
}
// Render the missed-question review page on mobile, or the results screen on desktop.
SCREEN_RENDERERS.review = () => {
  if (isDesktopLayout()) return SCREEN_RENDERERS.results()
  return renderMobileLayout(
    `${renderTopBar('Results', calculateGameStats().missed.length + ' questions', 'toResults')}<h1 class="h1">Let's review</h1>${renderMissedQuestionReview(false)}`,
  )
}

// Search and filter the built-in theme library.
SCREEN_RENDERERS.library = () => {
  const searchQuery = gameState.libQuery.toLowerCase()
  const categories = ['All', 'Board game', 'More themes']
  const matchingThemes = allThemes().filter(
    (theme) =>
      (gameState.libCat === 'All' || theme.cat === gameState.libCat) &&
      theme.name.toLowerCase().includes(searchQuery),
  )
  const libraryMarkup = `<h1 class="h1">Theme library</h1><label class="input">${renderIcon('search')}<input id="libq" placeholder="Search themes" value="${escapeHtml(gameState.libQuery)}" aria-label="Search themes"></label>
 <div class="strip">${categories.map((category) => `<button class="badge ${category === gameState.libCat ? 'default' : 'outline'}" data-a="cat" data-c="${category}">${category}</button>`).join('')}</div>
 <div class="stack">${matchingThemes.map((theme) => `<button class="list-item" data-a="preview" data-t="${theme.id}"><span class="thic">${renderThemeIcon(theme.id)}</span><span class="grow stack" style="gap:0"><span class="label" style="font-size:14px">${escapeHtml(theme.name)}</span><span class="small muted">${themeInfo(theme)}</span></span>${renderIcon('chevR')}</button>`).join('') || '<p class="muted center">No theme found.</p>'}</div>
 ${libraryReturnScreen === 'players' ? `<div class="row" style="padding:16px 0"><button class="btn outline" data-a="go" data-s="players">${renderIcon('chevL')}Back to new game</button></div>` : ''}`
  if (isDesktopLayout()) return renderDesktopLayout(libraryMarkup)
  return renderMobileLayout(`${renderTopBar('Home', '', 'home')}${libraryMarkup}`)
}
