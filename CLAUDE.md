# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A Chrome Extension (Manifest V3) calculator. No build step, bundler, or dependencies — all files are static and loaded directly by Chrome.

## Loading the extension

1. Open `chrome://extensions` in Chrome
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked** and select this folder
4. After any file change, click **↺** on the extension card to reload

## Architecture

Single popup action (`manifest.json` → `popup.html`). No background service worker, content scripts, or Chrome storage API.

| File | Role |
|---|---|
| `popup.html` | Button markup — all buttons use `data-action` + optional `data-value` attributes |
| `popup.css` | Styling — 4-column CSS Grid for main buttons, separate grids for sci/mem panels |
| `popup.js` | All logic — single `state` object, event delegation, keyboard handler |
| `manifest.json` | MV3 manifest, declares only the popup action |

### State model

A single plain object `state` drives the entire UI. `updateDisplay()` is the only function that writes to the DOM — always call it after mutating state.

```js
{
  current,            // string displayed as the result
  operand,            // left-hand number (null if none pending)
  operator,           // '+' | '-' | '*' | '/' | '^' | null
  waitingForOperand,  // true after an operator or equals is pressed
  expression,         // string shown in the small line above the result
  angleMode,          // 'DEG' | 'RAD' — used by trig functions in handleSci()
}
```

### Button dispatch

All button clicks are handled via event delegation on `.buttons` and `#sciPanel`. Each button carries `data-action` (e.g. `digit`, `op`, `sci`, `clear`) and optionally `data-value`. The `dispatch(btn)` function routes to the matching handler, then calls `updateDisplay()`.

### Panels

- **History panel** (`#historyPanel`) — slides open via `max-height` CSS transition; history array capped at 30 entries; clicking an entry restores that result into `state.current`.
- **Scientific panel** (`#sciPanel`) — toggled via `.visible` class; when visible, shows a DEG/RAD badge in the display header.
