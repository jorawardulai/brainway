// Show the tutorial on a first visit, then render the initial screen.
try {
  if (!localStorage.getItem('bw-tuto')) {
    gameState.overlay = 'tuto'
    gameState.tutoStep = 0
  }
} catch (e) {}
renderApp()
