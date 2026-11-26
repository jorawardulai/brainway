# Brainway – companion web app

Plain HTML, CSS and JavaScript. No build step, no install.

## Open it
- Double-click `index.html`, or
- in VS Code, install the **Live Server** extension, right-click `index.html` → **Open with Live Server** (reloads on every save).

## Project structure
- `index.html` – page shell and ordered JavaScript entry points
- `css/styles.css` – all styles. Colours are CSS variables at the top: theme colours `--red` (Orange), `--green` (Lime), `--yellow` (Raspberry), `--purple` (Lavender), plus `--night` and `--primary`
- `js/data.js` – theme and question-card data, plus theme and pawn helpers (the card format is explained at the top)
- `js/icons.js` – SVG icon paths and safe HTML escaping
- `js/game.js` – shared game state, question selection, scoring, and turn rules
- `js/ui.js` – reusable layouts, shared controls, and die markup
- `js/screens.js` – page and question-card rendering
- `js/overlays.js` – dialogs, board help, and tutorial panels
- `js/render.js` – application rendering, navigation, and notifications
- `js/actions.js` – delegated input handling, player ordering, and die animation
- `js/effects.js` – sound, undo history, saving, wake lock, and visual effects
- `js/app.js` – startup and initial render
- `logo/` – white Brainway logos (header and home)

The JavaScript files are classic scripts that share globals; keep their script tags in this order in `index.html`: `icons.js`, `data.js`, `game.js`, `ui.js`, `screens.js`, `overlays.js`, `render.js`, `effects.js`, `actions.js`, then `app.js`. There is no bundler or module-loading step.

Saved on the device (localStorage): sound on/off, tutorial seen, game in progress. At game setup, choose **Use a physical die** to enter physical roll results instead of using the app's die.
The "States" test panel only exists in the prototype artifact, not in this code.
