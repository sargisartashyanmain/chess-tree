# Move Tree

**English** · [Русский](README.ru.md) · [Español](README.es.md)

A chess trainer that runs entirely in the browser. No account, no server: progress stays in the browser, and a username goes only to the games site you pick. The one exception is playing a friend: PeerJS and Google servers help the two browsers find each other.

- **Roadmap**: what to learn at each rating, in the spirit of roadmap.sh, with progress marks.
- **Rating test**: 14 adaptive puzzles give a rating and a starting point.
- **Openings**: the Italian, Sicilian, French and Caro-Kann plus 9 gambits, with every move explained, the opponent’s replies and a map of all lines.
- **Daily plan and spaced review**: lines you studied and puzzles you missed come back after 1, 3, 7, 16, 35 and 90 days, and you play them from memory.
- **Game against the computer**: 7 levels, from the usual position or from any opening, then a full analysis at the press of a button: accuracy, the best moves and a coach’s comments.
- **Opponents with character**: seven of them, each with favourite openings and a weak spot.
- **Puzzles from your own mistakes**: after an analysis every serious mistake is explained in words and comes back for review.
- **Board vision**: coordinates, checks and captures, blindfold play.
- **Achievements** and a result card to share as a picture.
- **Your look**: dark and light themes, five boards, three piece sets. Quick search with Ctrl+K.
- **Keyboard and screen reader** support on the board.
- **Play a friend by link**, with clocks, draw offers, rematches and analysis. The browsers connect directly through [PeerJS](https://peerjs.com) (MIT); the site has no server of its own.
- **Analysis of your own games** from Lichess, Chess.com or a PGN: mistakes and the move where theory ended.
- **Your own repertoire**: lines and notes, PGN import and export.
- **Middlegame and endgame**: annotated examples, then practice, including endgames against the computer.
- **1031 puzzles** from real games, matched to your rating, and a 3-minute timed mode.
- **Results**: rating graph, weak themes and progress transfer in a file.
- **Works offline** and installs on a phone like an app.
- **Drawing on the board**: right mouse button, or the pencil on a touch screen.
- **Move quality icons**, from brilliant to blunder: on every possible move of the free board, on your moves against the computer and in game analysis, with the expected reply.
- **Sounds** for moves, captures, checks and answers, with a switch in the header.
- **Languages**: Russian, English, Spanish.

## Development

Node.js 22 or newer.

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm test` | checks the logic, lines, puzzles, rating test and translations |
| `npm run build` | builds the site into `dist/`, ready for any static hosting |
| `npm run e2e` | after a build, walks through the site in a real browser (needs Chrome) |
| `node --experimental-strip-types scripts/check-theory.mjs` | checks the opening theory with the engine |
| `node --experimental-strip-types scripts/check-content.mjs` | checks gambits and endgames with the engine and tablebases |
| `node scripts/fetch-puzzles.mjs` | rebuilds the puzzle set |
| `node scripts/fetch-gambit-puzzles.mjs` | rebuilds the opening puzzles |

## Translations

Texts in the code are written in Russian, and the Russian text is the key in `src/i18n/en.json` and `src/i18n/es.json`. To add a language, create a file with the same keys and add it to `src/i18n.ts` and to `scripts/i18n.test.mjs`. The tests report missing lines.

## Publishing on GitHub Pages

In the repository settings choose Pages → Source → GitHub Actions. Every push to `main` then tests, builds and publishes the site.

## Licence

GPL-3.0-or-later, see [LICENSE](LICENSE). The site ships with [Stockfish.js](https://github.com/nmrugg/stockfish.js) (GPLv3). Puzzles come from the [Lichess open database](https://database.lichess.org/) (CC0).
