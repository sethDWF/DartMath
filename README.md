# DartMath

A browser-based mental math practice game for darts players. Sharpen the subtraction skills needed in 301 and 501 scored darts games.

## How It Works

1. **Start a game** — choose 301 or 501 starting score
2. **Watch the throw** — the computer throws 3 darts at the board, one at a time, each landing in its scored position with individual scores displayed
3. **Do the math** — enter the new remaining score after the throw is subtracted
4. **Get feedback** — see if you're correct, track your accuracy, and keep going until the score reaches zero

## Features

- **Realistic SVG dartboard** — programmatically generated with accurate segments, triple/double rings, and bull zones
- **Animated dart throws** — darts fly in and land individually with board shake on impact
- **Per-dart scoring** — each dart's score (e.g. T20, D16, S5, BULL) is revealed as it lands
- **Chalkboard scoreboard** — styled like a real pub chalkboard with round history
- **Adjustable difficulty** — slider to control the average throw score range, changeable mid-game
- **Responsive layout** — works on desktop and tablet

## Getting Started

No build tools, no dependencies. Just open `index.html` in any modern browser.

```
git clone https://github.com/sethDWF/DartMath.git
cd DartMath
open index.html
```

## Tech Stack

- Vanilla HTML, CSS, JavaScript
- SVG for dartboard rendering
- Google Fonts (Permanent Marker) for chalk-style text

## Project Structure

```
DartMath/
├── index.html          # Single-page app entry point
├── css/
│   └── style.css       # Pub theme, chalkboard, animations
└── js/
    ├── dartboard.js    # SVG board, dart generation, positioning & animation
    ├── game.js         # Game state machine, scoring, validation
    └── app.js          # DOM wiring, event listeners, orchestration
```
