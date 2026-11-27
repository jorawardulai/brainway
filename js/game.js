// ---------- Shared game state
const MAX_PLAYERS = 6
let gameState
// Create the complete initial application state.
function createInitialState() {
  return {
    animDie: false,
    tutoStep: 0,
    confettiNow: false,
    screen: 'home',
    overlay: null,
    physicalDie: false,
    players: ['Léa', 'Tom', 'Inès'],
    starts: {},
    map: { ...DEFAULT_MAP },
    pickerColor: null,
    pickerChoice: null,
    pickerQuery: '',
    game: null,
    libQuery: '',
    libCat: 'All',
    preview: null,
    reviewFilter: 'All',
    toast: null,
    winner: null,
    menuOrder: false,
    startJust: null,
    startPhase: 'roll',
  }
}
gameState = createInitialState()
let viewMode = 'auto'
// Return a random integer from zero up to, but not including, the limit.
const randomInt = (limit) => Math.floor(Math.random() * limit)
// Return the index of the player with the highest starting roll; ties keep list order.
const getStartingPlayerIndex = () => {
  let startingPlayerIndex = 0
  for (let playerIndex = 1; playerIndex < gameState.players.length; playerIndex++) {
    const playerName = gameState.players[playerIndex]
    const startingPlayerName = gameState.players[startingPlayerIndex]
    if (gameState.starts[playerName] > gameState.starts[startingPlayerName])
      startingPlayerIndex = playerIndex
  }
  return startingPlayerIndex
}
// Return a shuffled copy without modifying the source array.
const shuffleArray = (items) => {
  const shuffledItems = [...items]
  for (let currentIndex = shuffledItems.length - 1; currentIndex > 0; currentIndex--) {
    const randomIndex = randomInt(currentIndex + 1)
    ;[shuffledItems[currentIndex], shuffledItems[randomIndex]] = [
      shuffledItems[randomIndex],
      shuffledItems[currentIndex],
    ]
  }
  return shuffledItems
}

// Initialize a new game with a shuffled question deck for every selected theme.
function initializeGame() {
  const decksByColor = {}
  for (const color of COLORS) {
    const theme = themeById(gameState.map[color.id])
    decksByColor[color.id] = shuffleArray(theme.cards.map((_, cardIndex) => cardIndex))
  }
  gameState.game = {
    turn: getStartingPlayerIndex(),
    round: 1,
    decks: decksByColor,
    card: null,
    colour: null,
    sel: null,
    checked: false,
    correct: null,
    die: null,
    history: [],
    reshuffled: false,
    streak: {},
    best: {},
    lastStreak: 0,
  }
  gameState.winner = null
}
// Return the active game's state, if a game has started.
const getCurrentGame = () => gameState.game
// Return the player whose turn it is.
const getCurrentPlayer = () => gameState.players[getCurrentGame().turn]
// Return the player who takes the next turn.
const getNextPlayer = () => gameState.players[(getCurrentGame().turn + 1) % gameState.players.length]

// Draw a question for the selected board colour and prepare its answer choices.
function drawQuestion(colorId) {
  const currentGame = getCurrentGame()
  currentGame.reshuffled = false
  let deck = currentGame.decks[colorId]
  const theme = themeById(gameState.map[colorId])
  if (!deck.length) {
    deck = currentGame.decks[colorId] = shuffleArray(
      theme.cards.map((_, cardIndex) => cardIndex),
    )
    currentGame.reshuffled = true
  }
  const cardIndex = deck.pop()
  const cardData = theme.cards[cardIndex]
  currentGame.typed = ''
  if (isTypedAnswerCard(cardData)) {
    const acceptedAnswers = cardData[1]
      .split('|')
      .map((answer) => answer.trim())
      .filter(Boolean)
    currentGame.card = {
      type: 'word',
      level: cardData[6] || '',
      kind: cardData[7] || (/_{3,}/.test(cardData[0]) ? 'gap' : 'riddle'),
      theme: theme.id,
      colour: colorId,
      q: cardData[0],
      accept: acceptedAnswers,
      answer: acceptedAnswers[0],
      e: cardData[5],
    }
  } else {
    const answerOptions = [cardData[1], cardData[2], cardData[3], cardData[4]].filter(Boolean)
    const answerOrder = shuffleArray(answerOptions.map((_, answerIndex) => answerIndex))
    currentGame.card = {
      type: 'mcq',
      level: cardData[6] || '',
      kind: 'quiz',
      theme: theme.id,
      colour: colorId,
      q: cardData[0],
      answers: answerOrder.map((answerIndex) => answerOptions[answerIndex]),
      right: answerOrder.indexOf(0),
      answer: cardData[1],
      e: cardData[5],
    }
  }
  currentGame.colour = colorId
  currentGame.sel = null
  currentGame.checked = false
  currentGame.correct = null
  currentGame.die = null
}
// Identify a card that expects a typed rather than multiple-choice answer.
const isTypedAnswerCard = (cardData) => !cardData[2] && !cardData[3] && !cardData[4]
// Separate a riddle's setup sentence from its final question.
const splitRiddleQuestion = (question) => {
  const match = String(question).match(/^([\s\S]*?[.!])\s*([^.!?]*\?)\s*$/)
  return match ? [match[1], match[2]] : [question, '']
}
const CARD_KIND_LABELS = { quiz: 'Quiz', gap: 'Fill the gap', riddle: 'Riddle' }
// Normalize typed answers so case, accents, punctuation, and articles do not matter.
const normalizeAnswer = (answer) =>
  String(answer || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^(the|a|an) /, '')
    .split(' ')
    .map((word) => (word.length > 3 && /[^s]s$/.test(word) ? word.slice(0, -1) : word))
    .join(' ')
// Include common parenthetical and "law" variants accepted by the card data.
const getAnswerVariants = (answer) => {
  const variants = [answer]
  const parentheticalMatch = answer.match(/^(.*?)\s*\((.*)\)\s*$/)
  if (parentheticalMatch) variants.push(parentheticalMatch[1], parentheticalMatch[2])
  for (const variant of [...variants])
    if (/ law$/i.test(variant)) variants.push(variant.replace(/ law$/i, ''))
  return variants
}
// Compare a typed response against all accepted answer variants.
const isCorrectAnswer = (typedAnswer, acceptedAnswers) => {
  const normalizedTypedAnswer = normalizeAnswer(typedAnswer)
  return (
    !!normalizedTypedAnswer &&
    acceptedAnswers.some((acceptedAnswer) =>
      getAnswerVariants(acceptedAnswer).some(
        (variant) => normalizeAnswer(variant) === normalizedTypedAnswer,
      ),
    )
  )
}
// Record the answer and update player streaks and question history.
function checkAnswer() {
  const currentGame = getCurrentGame()
  currentGame.checked = true
  currentGame.correct =
    currentGame.card.type === 'word'
      ? isCorrectAnswer(currentGame.typed, currentGame.card.accept)
      : currentGame.sel === currentGame.card.right
  currentGame.streak = currentGame.streak || {}
  currentGame.best = currentGame.best || {}
  const playerName = getCurrentPlayer()
  currentGame.prevStreak = currentGame.streak[playerName] || 0
  currentGame.streak[playerName] = currentGame.correct
    ? (currentGame.streak[playerName] || 0) + 1
    : 0
  currentGame.best[playerName] = Math.max(
    currentGame.best[playerName] || 0,
    currentGame.streak[playerName],
  )
  currentGame.lastStreak = currentGame.streak[playerName]
  currentGame.history.push({
    player: playerName,
    theme: currentGame.card.theme,
    colour: currentGame.colour,
    q: currentGame.card.q,
    a: currentGame.card.answer,
    e: currentGame.card.e,
    ok: currentGame.correct,
  })
}
// Mark a typed answer as correct when the group accepts a minor typo.
function acceptAnswerTypo() {
  const currentGame = getCurrentGame()
  const playerName = getCurrentPlayer()
  currentGame.correct = true
  currentGame.streak[playerName] = (currentGame.prevStreak || 0) + 1
  currentGame.best[playerName] = Math.max(
    currentGame.best[playerName] || 0,
    currentGame.streak[playerName],
  )
  currentGame.lastStreak = currentGame.streak[playerName]
  const latestHistoryEntry = currentGame.history[currentGame.history.length - 1]
  if (latestHistoryEntry) latestHistoryEntry.ok = true
}
// Advance the turn and clear the previous question and die result.
function advanceToNextPlayer() {
  const currentGame = getCurrentGame()
  currentGame.turn = (currentGame.turn + 1) % gameState.players.length
  if (currentGame.turn === 0) currentGame.round++
  currentGame.card = null
  currentGame.colour = null
  currentGame.die = null
  gameState.screen = 'turn'
}
// Return the remaining cards in a theme deck, or its full count before play starts.
const getCardsRemaining = (colorId) =>
  getCurrentGame()
    ? getCurrentGame().decks[colorId].length
    : themeById(gameState.map[colorId]).cards.length
