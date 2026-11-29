# Tic Tac Toe — Premium Edition

A polished, offline-ready Tic-Tac-Toe game built with React + Vite. It has a glassmorphism dark theme (plus light theme), animated marks, a winning-line animation, confetti, synthesized sound effects, ambient music and an unbeatable minimax AI.

## Features

- **Modes:** Player vs Player on one device, or Player vs AI with three levels:
  - **Easy:** random moves
  - **Medium:** wins and blocks, prefers the centre and corners, but can be beaten with forks
  - **Hard:** perfect play with memoised minimax. A test checks every possible game, and it never loses
- **Gameplay:** alternating starting player each round, undo (in AI mode it steps back to your previous turn), restart, new match, exit with confirmation, a match scoreboard and a highlighted winning line
- **Results:** a WINNER! / IT'S A DRAW! screen with Play again, New match and Home. Press Esc to close it and look at the final board
- **Statistics:** total games, Player X wins, Player O wins, computer wins, draws, win rate against the AI, and a history of the last 50 matches. Everything is saved in `localStorage`, and resetting asks for confirmation first
- **Settings:** sound effects, background music, dark/light theme, animations and vibration. All settings are saved and survive a refresh
- **Accessibility:** semantic HTML, ARIA roles and labels, dialogs that trap focus, a board you can play with the arrow keys (Enter to place), keys `1`–`9` to pick a cell, `U` to undo, `R` to restart, and support for the system "reduce motion" setting
- **Responsive:** designed mobile-first, from 320px phones to 4K screens, in portrait and landscape, with safe-area insets and container-query sizing for the board
- **Offline:** a service worker caches the app shell. All audio is generated with the Web Audio API, so there are no audio files to download

## Scripts

```bash
npm install
npm run dev      # start the dev server
npm test         # unit tests: win detection, AI (exhaustive check that Hard never loses), stats
npm run build    # production build in dist/
npm run preview  # serve the production build
```

## Structure

```
src/
  lib/          pure logic: game rules, AI, stats model, storage, audio, haptics
  hooks/        useGame — all match state and actions
  state/        Settings and Stats context providers (saved to localStorage)
  components/   reusable UI: Board, Mark, Modal, Button, Toggle, Segmented, Confetti, …
  screens/      HomeScreen, GameScreen
  styles/       design tokens, components, screen styles
```
