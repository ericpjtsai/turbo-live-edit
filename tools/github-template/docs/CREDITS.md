# Turbo credits

The credit pill shows the user's Turbo credit balance; clicking it opens the details (available credits, % remaining, reset date and a bar). It is built and styled, and it is **ready to connect**: it reads one small JSON shape, and nothing else in the page needs to change.

## Where it is

| Version | Place |
|---|---|
| Original (`index.html`) and Version 2 (`script-right.html`) | Top right of the project, next to the title. The details open below it. |
| Version 3 (`version-3.html`) | Under the chat box, on the right (the info icon for the AI disclaimer is on the left). The details open above it, as wide as the chat box. `tools/fork_v3.py` moves the same `#credits` element there. |

## The code

Search `src/app.js` (or the main script in `index.html`) for **`CREDITS:START`**. Everything is in that block:

| Piece | What it does |
|---|---|
| `TurboCredits.set({ available, total, resetsOn })` | Shows a balance. `available` and `total` are credits (numbers); `resetsOn` is a date, `YYYY-MM-DD`. Missing fields keep their current value. Returns the new balance. |
| `TurboCredits.refresh(reason)` | Loads the balance from `window.TURBO_CREDITS_ENDPOINT` and calls `set` with the answer. Without an endpoint it does nothing. A failed request keeps the current balance and logs a warning. |
| `TurboCredits.get()` | The balance shown now. |
| `TurboCredits.open(true / false)` | Opens or closes the details. |
| `turbo:credits` event on `window` | Fires after every change; `event.detail` is the new balance. |
| `#credits[data-level="low"]` | Set when 10% or less is left. No style uses it yet; add one when the design has a low-balance state. |

Formatting follows the design: the pill rounds **down** to one decimal (1,495,797 → `1.4M`, 950,000 → `950K`); the details show the full number (`1,495,797`), the percentage rounded to a whole number, and `Resets on Dec 1`.

`refresh` already runs:

- on page load (`reason=load`),
- after **Generate video** finishes (`reason=generate`),
- after a scene re-renders (`reason=scene-render`).

So once the endpoint answers with the real balance, the pill follows what the user spends without more front-end work.

## The endpoint

`GET <TURBO_CREDITS_ENDPOINT>?reason=load|generate|scene-render` → `200` with:

```json
{ "available": 1500000, "total": 1500000, "resetsOn": "2027-01-01" }
```

- **On claude.ai** (the published artifact) there is no endpoint, so the page shows its demo balance (1,500,000 of 1,500,000, resets Jan 1) and nothing is deducted.
- **GitHub export** (`npm start`): `index.html` sets `window.TURBO_CREDITS_ENDPOINT = '/api/credits'`, and `server.mjs` answers it from `handleCredits`. That function is a stand-in: it returns `TURBO_CREDITS_AVAILABLE`, `TURBO_CREDITS_TOTAL` and `TURBO_CREDITS_RESETS_ON` from `.env` (or the demo numbers). Replace its body with a lookup of the signed-in user's balance in the billing service.

## Still to decide (product, not code)

- What each action costs, and whether the page should warn before **Generate video** when the balance is too low. The place to check is `generateVideo` in `src/app.js`; read `TurboCredits.get().available` there.
- A low-balance and an out-of-credits look for the pill (use `data-level`).
- Where "Get more credits" goes, if the details should link somewhere.

## Tests

`tests/live-edit.test.mjs` checks, on every version:

- the pill and the details;
- Esc and an outside click close the details;
- `TurboCredits.set()` updates every number, the bar and the label;
- the `turbo:credits` event fires;
- a fake balance endpoint drives the same update.

`tests/v3-layout.test.mjs` checks where the pill sits in Version 3. `tests/harness.mjs` answers `/api/credits` like `server.mjs`.
