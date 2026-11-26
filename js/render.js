// Render the active screen, open dialog, and any visible status notification.
const applicationRoot = document.getElementById('app')
// Rebuild the app markup while preserving focus and updating saved game state.
function renderApp() {
  const preservedFocus =
    document.activeElement &&
    applicationRoot.contains(document.activeElement) &&
    document.activeElement.id
      ? { id: document.activeElement.id, selectionStart: document.activeElement.selectionStart }
      : null
  let screenName = gameState.screen
  const gameOnlyScreens = ['turn', 'question', 'feedback', 'free', 'die', 'results', 'review']
  if (!getCurrentGame() && gameOnlyScreens.includes(screenName))
    screenName = 'home'
  let screenMarkup = SCREEN_RENDERERS[screenName]()
  if (gameState.overlay)
    screenMarkup += `<div class="dim" data-a="closeBg"><div class="sheet" role="dialog" aria-modal="true"><div class="handle"></div>${OVERLAY_RENDERERS[gameState.overlay]()}</div></div>`
  if (gameState.toast) screenMarkup += `<div class="toast" role="status">${escapeHtml(gameState.toast)}</div>`
  applicationRoot.innerHTML = screenMarkup
  if (preservedFocus) {
    const focusedElement = document.getElementById(preservedFocus.id)
    if (focusedElement) {
      focusedElement.focus()
      try {
        if (preservedFocus.selectionStart != null) {
          focusedElement.setSelectionRange(
            preservedFocus.selectionStart,
            preservedFocus.selectionStart,
          )
        }
      } catch (e) {}
    }
  }
  bindPlayerReordering()
  persistGame()
  gameState.dealNow = false
  gameState.flipNow = false
  if (gameState.confettiNow) {
    gameState.confettiNow = false
    showConfetti()
  }
}
// Small status notifications and screen navigation.
let toastTimeout
// Display a brief status message and remove it after the existing timeout.
function showToast(message) {
  gameState.toast = message
  renderApp()
  clearTimeout(toastTimeout)
  toastTimeout = setTimeout(() => {
    gameState.toast = null
    renderApp()
  }, 2200)
}
// Navigate to a screen, close dialogs, and reset its scroll position.
const navigateToScreen = (screenName) => {
  gameState.screen = screenName
  gameState.overlay = null
  renderApp()
  const scrollContainer = applicationRoot.querySelector('.scroll,.dk-main')
  if (scrollContainer) scrollContainer.scrollTop = 0
}
