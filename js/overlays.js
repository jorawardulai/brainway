// ---------- Dialog and help-panel renderers
const OVERLAY_RENDERERS = {}

// Render the theme picker and prevent assigning one theme to multiple colours.
OVERLAY_RENDERERS.picker = () => {
  const colorId = gameState.pickerColor
  const searchQuery = gameState.pickerQuery.toLowerCase()
  const findOtherColorUsingTheme = (themeId) =>
    COLORS.find((color) => color.id !== colorId && gameState.map[color.id] === themeId)
  return `<div class="row">${renderColourSwatch(colorId, '')}<h2 class="h2 grow">Theme for ${getColourName(colorId)}</h2><button class="iconbtn" data-a="close" aria-label="Close">${renderIcon('x', 'l')}</button></div>
 <label class="input">${renderIcon('search')}<input id="pq" placeholder="Search themes" value="${escapeHtml(gameState.pickerQuery)}" aria-label="Search themes"></label>
 <div class="stack">${allThemes()
   .filter((theme) => theme.name.toLowerCase().includes(searchQuery))
   .map((theme) => {
     const colorAlreadyUsingTheme = findOtherColorUsingTheme(theme.id)
     const isSelected = gameState.pickerChoice === theme.id
     return `<button class="list-item ${isSelected ? 'checked' : ''}" data-a="choose" data-t="${theme.id}" ${colorAlreadyUsingTheme ? 'disabled' : ''}><span class="thic">${renderThemeIcon(theme.id)}</span><span class="grow stack" style="gap:0"><span class="label" style="font-size:14px">${escapeHtml(theme.name)}</span><span class="small muted">${colorAlreadyUsingTheme ? 'Already used on ' + getColourName(colorAlreadyUsingTheme.id) : `${themeInfo(theme)}`}</span></span><span class="radio ${isSelected ? 'on' : ''}"></span></button>`
   })
   .join('')}</div>
 <div class="sticky-cta"><button class="btn primary lg block" data-a="usePick" ${gameState.pickerChoice ? '' : 'disabled'}>${gameState.pickerChoice ? 'Use ' + escapeHtml(themeById(gameState.pickerChoice).name) : 'Pick a theme'}</button></div>`
}
// Render game controls, including editing the current turn order.
OVERLAY_RENDERERS.menu =
  () => `<div class="row"><h2 class="h2 grow">Game menu</h2><button class="iconbtn" data-a="close" aria-label="Close">${renderIcon('x', 'l')}</button></div>
 <button class="btn outline block" data-a="rules">${renderIcon('book')}How to play</button>
 <button class="btn outline block" data-a="toggleOrder">${renderIcon('users')}Edit turn order</button>
 ${gameState.menuOrder ? `<div class="stack">${gameState.players.map((playerName, playerIndex) => `<div class="prow"><span class="num">${playerIndex + 1}</span><span class="grow">${escapeHtml(playerName)}</span><button class="iconbtn" data-a="mup" data-i="${playerIndex}" ${playerIndex === 0 ? 'disabled' : ''} aria-label="Move up">${renderIcon('chevU')}</button><button class="iconbtn" data-a="mdown" data-i="${playerIndex}" ${playerIndex === gameState.players.length - 1 ? 'disabled' : ''} aria-label="Move down">${renderIcon('chevD')}</button></div>`).join('')}</div>` : ''}
 <button class="btn outline block" data-a="declare">${renderIcon('trophy')}Declare a winner</button>
 ${gameState.confirmQuit ? `<div class="callout"><span class="small grow">Quit now? This game will be lost.</span></div><div class="row"><button class="btn outline grow" data-a="noQuit">Keep playing</button><button class="btn primary grow" data-a="quit">Quit game</button></div>` : `<button class="btn ghost block" data-a="askQuit">Quit without results</button>`}`
// Render player selection for declaring a winner.
OVERLAY_RENDERERS.winner =
  () => `<div class="row"><span class="trophy" style="width:40px;height:40px;margin:0">${renderIcon('trophy', 'l')}</span><h2 class="h2 grow">Who reached the finish?</h2><button class="iconbtn" data-a="close" aria-label="Close">${renderIcon('x', 'l')}</button></div>
 <p class="muted" style="margin:0">The first pawn on the last square of the board wins.</p>
 <div class="stack">${gameState.players
   .map((playerName, playerIndex) => {
     const isWinner = gameState.winner === playerName
     return `<button class="list-item ${isWinner ? 'checked' : ''}" data-a="winner" data-p="${escapeHtml(playerName)}"><span class="num ${isWinner ? 'on' : ''}">${playerIndex + 1}</span><span class="grow label" style="font-size:15px">${escapeHtml(playerName)}</span><span class="radio ${isWinner ? 'on' : ''}"></span></button>`
   })
   .join('')}</div>
 <button class="btn primary lg block" data-a="endGame" ${gameState.winner ? '' : 'disabled'}>${gameState.winner ? renderIcon('trophy') + escapeHtml(gameState.winner) + ' wins · See the results' : 'Tap the winner'}</button>
 <button class="btn ghost block" data-a="close">Not yet, keep playing</button>`
const TUTORIAL_STEPS = [
  [
    'Set up the game',
    'Add the players in turn order, then give each colour of the board a theme of question cards.',
    () =>
      ['red', 'green', 'purple', 'yellow']
        .map(
          (colorId) =>
            `<span class="sw c-${colorId}" style="width:44px;height:44px;border-radius:12px"></span>`,
        )
        .join(''),
  ],
  [
    'Play a turn',
    'Tap the colour of your square and read the card on the phone. Right answer? Roll the die and move. On a white square, skip the question and roll. If you chose a physical die, enter its result.',
    () =>
      `<div class="mini-face">${[1, 3, 5, 7, 9].map((pipPosition) => `<i style="grid-area:${Math.ceil(pipPosition / 3)}/${((pipPosition - 1) % 3) + 1}"></i>`).join('')}</div>${renderIcon('chevR', 'l')}<span class="badge success" style="font-size:14px;padding:6px 12px">Move 5 squares</span>`,
  ],
  [
    'The board does the rest',
    'x2, +2, -2, ladders and Jokers are played on the board. Tapped the wrong thing? Use Undo at the top of the screen.',
    () =>
      `<span class="badge outline" style="font-size:15px;padding:6px 12px">x2</span><span class="badge outline" style="font-size:15px;padding:6px 12px">+2</span><span class="badge outline" style="font-size:15px;padding:6px 12px">Joker</span><span class="iconbtn" style="background:var(--background)">${renderIcon('undo', 'l')}</span>`,
  ],
]
// Render the current step of the first-time tutorial.
OVERLAY_RENDERERS.tuto = () => {
  const stepIndex = gameState.tutoStep
  const tutorialStep = TUTORIAL_STEPS[stepIndex]
  const isLastStep = stepIndex === TUTORIAL_STEPS.length - 1
  return `<div class="row"><span class="small muted grow">Welcome to Brainway · ${stepIndex + 1} of ${TUTORIAL_STEPS.length}</span><button class="btn ghost sm" data-a="tutoEnd">Skip</button></div>
 <div class="tuto-art">${tutorialStep[2]()}</div><h2 class="h2">${tutorialStep[0]}</h2><p class="muted" style="margin:0">${tutorialStep[1]}</p><div class="dots">${TUTORIAL_STEPS.map((_, index) => `<i class="${index === stepIndex ? 'on' : ''}"></i>`).join('')}</div>
 <div class="row">${stepIndex ? `<button class="btn outline" data-a="tutoPrev">${renderIcon('chevL')}Back</button>` : ''}<button class="btn primary grow" data-a="${isLastStep ? 'tutoEnd' : 'tutoNext'}">${isLastStep ? "Let's play" : 'Next'}${renderIcon('arrowR')}</button></div>`
}
// Render explanations for each type of square on the game board.
OVERLAY_RENDERERS.squares = () => {
  const renderSquareDescription = (squareMarkup, title, description) =>
    `<div class="sqrow">${squareMarkup}<span class="grow stack" style="gap:2px"><b class="label" style="font-size:14px">${title}</b><span class="small muted">${description}</span></span></div>`
  return `<div class="row"><h2 class="h2 grow">Board squares</h2><button class="iconbtn" data-a="close" aria-label="Close">${renderIcon('x', 'l')}</button></div>
 <div class="stack" style="gap:10px">
 ${renderSquareDescription(`<span class="sq sq4">${COLORS.map((color) => `<i class="c-${color.id}"></i>`).join('')}</span>`, 'Colour square', `Tap this colour in the app and answer a card from its theme: ${COLORS.map((color) => escapeHtml((themeById(gameState.map[color.id]) || {}).name || color.name)).join(', ')}.`)}
 ${renderSquareDescription(`<span class="sq free"></span>`, 'Free square', `No question: tap the white square in the app and roll the die.`)}
 ${renderSquareDescription(`<span class="sq joker">${renderIcon('shuffle')}</span>`, 'Joker', `You pick the colour you want to answer.`)}
 ${renderSquareDescription(`<span class="sq c-red"><b>+2</b></span>`, 'Bonus +2 / −2', `On orange and raspberry squares. Answer right, then move 2 squares forward or back.`)}
 ${renderSquareDescription(`<span class="sq c-green"><b>×2</b></span>`, 'Bonus ×2 / skip', `On lime and lavender squares. ×2 doubles your roll, skip makes you miss your next turn.`)}
 ${renderSquareDescription(`<span class="sq portal"></span>`, 'Secret passage', `Land on a glowing end and jump along the path to the other end.`)}
 ${renderSquareDescription(`<span class="sq finish">${renderIcon('trophy')}</span>`, 'Finish', `The first pawn on the brain in the middle wins. Tap the trophy to end the game.`)}
 </div><div class="sticky-cta"><button class="btn primary lg block" data-a="close">Got it</button></div>`
}
// Render the complete game rules.
OVERLAY_RENDERERS.rules =
  () => `<div class="row"><h2 class="h2 grow">How to play</h2><button class="iconbtn" data-a="close" aria-label="Close">${renderIcon('x', 'l')}</button></div>
 <ol style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:8px"><li><b>Start:</b> each player rolls the die (or enters their physical die result) and puts their pawn on that square.</li><li><b>Your turn:</b> tap the colour of the square your pawn is on and read the question on the phone.</li><li><b>Answer:</b> right answer, roll the die and move. Wrong answer, you stay.</li><li><b>Joker:</b> you pick the colour. <b>Free white square:</b> skip the question and roll the die.</li><li><b>Special squares</b> (×2, +2, −2, roll again, skip, secret passages) are played on the board.</li><li><b>Win:</b> the first player to reach the end of the path wins. Tap <b>Declare a winner</b> to see the results.</li></ol>
 <button class="btn primary block" data-a="close">Got it</button>`
// Preview a theme and up to three sample question cards.
OVERLAY_RENDERERS.preview = () => {
  const theme = themeById(gameState.preview)
  return `<div class="row"><h2 class="h2 grow">${escapeHtml(theme.name)}</h2><button class="iconbtn" data-a="close" aria-label="Close">${renderIcon('x', 'l')}</button></div><span class="muted">${themeInfo(theme)}${theme.custom ? ' · Made on this device' : ''}</span>
 ${theme.cards
   .slice(0, 3)
   .map(
     (card) =>
       `<div class="card" style="gap:6px"><b>${escapeHtml(card[0])}</b><span class="small ok">${renderIcon('check')} ${escapeHtml(card[1])}</span></div>`,
   )
   .join('')}<span class="small muted">And ${Math.max(0, theme.cards.length - 3)} more cards.</span>
 <button class="btn primary block" data-a="close">Close</button>`
}
