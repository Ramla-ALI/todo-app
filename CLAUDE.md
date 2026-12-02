# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this app is

A small, friendly to-do list that runs entirely in the browser. It has no build step, no dependencies and no backend. It is published with GitHub Pages at https://ramla-ali.github.io/todo-app/.

The owner is learning to code, so explanations should be clear and written in plain language.

### Files

| File | What it does |
|------|--------------|
| `index.html` | The page: theme button, heading, add-task form, task list (`#todo-list`), counter (`#task-counter`) and the hidden "All done!" box (`#celebration`). Loads `style.css` and `script.js` (with `defer`). |
| `script.js` | All the behaviour (details below). |
| `style.css` | Styling. Colours are CSS variables on `:root`. `body.dark` overrides them for dark mode. Also holds the confetti animation, which is hidden when `prefers-reduced-motion` is set. Loads the Nunito font from Google Fonts, with Arial as the fallback. |
| `README.md` | Public description of the project. |

### How `script.js` works

- **State lives in the DOM.** Nothing holds the tasks in a JavaScript array. The `<li>` elements in `#todo-list` are the source of truth. `saveTasks()` reads them back out and writes them to `localStorage`.
- **localStorage keys:**
  - `tasks`: a JSON array of `{ text, done }`
  - `theme`: `"dark"` or `"light"`. If it's missing, the page shows light mode.
- **Flow:**
  - `addTaskToPage(text, isDone)` builds one `<li>`: a label with a checkbox and a `<span>` for the text, plus a Delete button. It wires up the events: ticking a checkbox calls `saveTasks`, and Delete removes the item and then calls `saveTasks`.
  - `saveTasks()` writes to localStorage and then calls `updateCounter()`.
  - `updateCounter()` shows "No tasks yet" or "X of Y done". When the list *becomes* all done (it tracks this with `wasAllDone`), it picks a random affirmation and calls `launchConfetti()`. It also shows or hides `#celebration`.
  - `launchConfetti()` adds 80 `.confetti` spans to the page and removes each one after 5 seconds.
  - Submitting the form trims the input, ignores it if empty, adds the task, saves, then clears and refocuses the input.
  - On page load the script runs `loadTasks()`, then `updateCounter()`, then `showTheme(localStorage.getItem("theme"))`.

## Running locally

Nothing needs installing. Either:

- open `index.html` directly in a browser, or
- serve the folder (closer to how GitHub Pages serves it):
  ```sh
  python3 -m http.server 8000
  # then visit http://localhost:8000
  ```

To start with an empty list, clear the site's localStorage in the browser's DevTools (Application → Local Storage).

## Testing

**There is no test setup yet.** The first change that needs tests should propose one before adding it. A reasonable choice is Node with Vitest and jsdom, which can load `index.html` and `script.js` and check the DOM and `localStorage`. Adding a test setup creates a `package.json` and other new files, so explain it and get agreement first. After that, record the test command here.

## Rules for working in this repo

1. **Write tests for any change.** Every code change comes with tests that cover it, and the tests must pass before the work counts as done. If a change truly can't be tested automatically (for example, a purely visual CSS tweak), say so and explain how to check it by hand instead.
2. **Don't change app behaviour without asking.** This covers anything a user would notice: features, text, colours and layout, localStorage keys or formats, and accessibility attributes. Ask before changing any of it, even when it looks like a bug fix or an improvement. Refactors must keep behaviour exactly the same. If you spot a bug, report it and ask before fixing it.
3. **Explain each change before making it.** Before editing a file, say in plain language what you will change, why, and how it affects the app. Then make the edit.
