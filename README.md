# Calculator — Chrome Extension

A clean, scientific calculator Chrome extension built with Manifest V3. No build step, bundler, or dependencies — all files are static and loaded directly by Chrome.

<img width="320" height="523" alt="image" src="https://github.com/user-attachments/assets/55bb8897-71a8-4ba1-8218-914d29a5c425" />

## Features

- **Standard arithmetic** — addition, subtraction, multiplication, division
- **Scientific panel** — sin, cos, tan, √x, x², xʸ, 1/x, log, ln, π, e
- **Angle mode** — toggle between DEG and RAD for trig functions
- **History panel** — last 30 calculations; click any entry to restore its result
- **Keyboard support** — type numbers and operators directly
- **Sign toggle and backspace**

## Installation

1. Open `chrome://extensions` in Chrome
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked** and select this folder
4. The calculator icon will appear in the Chrome toolbar

After any file change, click **↺** on the extension card to reload.

## File Overview

| File | Role |
|---|---|
| `manifest.json` | MV3 manifest, declares only the popup action |
| `popup.html` | Button markup — all buttons use `data-action` + optional `data-value` attributes |
| `popup.css` | Styling — 4-column CSS Grid for main buttons, separate grids for sci/mem panels |
| `popup.js` | All logic — single `state` object, event delegation, keyboard handler |

## Architecture

All button clicks are handled via event delegation. Each button carries a `data-action` attribute (e.g. `digit`, `op`, `sci`, `clear`) and optionally `data-value`. The `dispatch(btn)` function routes to the matching handler, then calls `updateDisplay()`.

A single `state` object drives the entire UI:

```js
{
  current,           // string displayed as the result
  operand,           // left-hand number (null if none pending)
  operator,          // '+' | '-' | '*' | '/' | '^' | null
  waitingForOperand, // true after an operator or equals is pressed
  expression,        // string shown above the result
  angleMode,         // 'DEG' | 'RAD'
}
```

`updateDisplay()` is the only function that writes to the DOM.
