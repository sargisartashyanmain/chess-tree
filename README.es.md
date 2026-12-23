# Árbol de jugadas

[English](README.md) · [Русский](README.ru.md) · **Español**

Un entrenador de ajedrez que funciona por completo en el navegador, sin registro ni servidor.

- **Ruta**: qué aprender en cada nivel, al estilo de roadmap.sh, con marcas de progreso.
- **Prueba de nivel**: 14 ejercicios que se adaptan a tus respuestas y muestran por dónde empezar.
- **Gambitos**: 9 gambitos con cada jugada explicada, respuestas del rival y un mapa de todas las variantes.
- **Medio juego y finales**: ejemplos comentados y luego práctica, también contra el ordenador.
- **935 ejercicios** de partidas reales, según tu nivel.
- **Dibujo en el tablero**: con el botón derecho o con el lápiz en pantallas táctiles.
- **Idiomas**: ruso, inglés y español.

## Desarrollo

Hace falta Node.js 22 o posterior.

```bash
npm install
npm run dev
```

`npm test` ejecuta las comprobaciones y `npm run build` genera el sitio en `dist/`. Los demás comandos, las traducciones y la publicación se explican en el [README en inglés](README.md).

## Licencia

GPL-3.0-or-later, véase [LICENSE](LICENSE). El sitio incluye [Stockfish.js](https://github.com/nmrugg/stockfish.js) (GPLv3). Los ejercicios proceden de la [base abierta de Lichess](https://database.lichess.org/) (CC0).
