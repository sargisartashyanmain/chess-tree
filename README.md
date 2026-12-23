# Move Tree

**English** · [Русский](README.ru.md) · [Español](README.es.md)

A chess trainer that runs entirely in the browser. No account, no server.

- **Roadmap**: what to learn at each rating, in the spirit of roadmap.sh, with progress marks.
- **Rating test**: 14 adaptive puzzles give a rating and a starting point.
- **Gambits**: 9 gambits with every move explained, opponent’s replies and a map of all lines.
- **Middlegame and endgame**: annotated examples, then practice, including endgames against the computer.
- **935 puzzles** from real games, matched to your rating.
- **Drawing on the board**: right mouse button, or the pencil on a touch screen.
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
| `node --experimental-strip-types scripts/check-theory.mjs` | checks the opening theory with the engine |
| `node --experimental-strip-types scripts/check-content.mjs` | checks gambits and endgames with the engine and tablebases |
| `node scripts/fetch-puzzles.mjs` | rebuilds the puzzle set |

## Translations

Texts in the code are written in Russian, and the Russian text is the key in `src/i18n/en.json` and `src/i18n/es.json`. To add a language, create a file with the same keys and add it to `src/i18n.ts` and to `scripts/i18n.test.mjs`. The tests report missing lines.

## Publishing on GitHub Pages

In the repository settings choose Pages → Source → GitHub Actions. Every push to `main` then tests, builds and publishes the site.

## Licence

GPL-3.0-or-later, see [LICENSE](LICENSE). The site ships with [Stockfish.js](https://github.com/nmrugg/stockfish.js) (GPLv3). Puzzles come from the [Lichess open database](https://database.lichess.org/) (CC0).
