# Árbol de jugadas

[English](README.md) · [Русский](README.ru.md) · **Español**

Un entrenador de ajedrez que funciona por completo en el navegador, sin registro ni servidor. El progreso se queda en el navegador y tu usuario solo se envía al sitio de partidas que elijas. La única excepción es jugar con un amigo: los servidores de PeerJS y Google ayudan a los navegadores a encontrarse.

- **Ruta**: qué aprender en cada nivel, al estilo de roadmap.sh, con marcas de progreso.
- **Prueba de nivel**: 14 ejercicios que se adaptan a tus respuestas y muestran por dónde empezar.
- **Aperturas**: Italiana, Siciliana, Francesa y Caro-Kann, además de 9 gambitos, con cada jugada explicada, respuestas del rival y un mapa de todas las variantes.
- **Plan diario y repaso**: las variantes estudiadas y los ejercicios fallados vuelven tras 1, 3, 7, 16, 35 y 90 días, y las variantes se juegan de memoria.
- **Partida contra el ordenador**: 7 niveles, desde la posición inicial o desde cualquier apertura, y al terminar, un análisis completo con un botón: precisión, mejores jugadas y comentarios del entrenador.
- **Rivales con carácter**: siete personajes, cada uno con sus aperturas favoritas y su punto débil.
- **Ejercicios de tus errores**: tras el análisis, cada error serio se explica con palabras y vuelve en el repaso.
- **Visión del tablero**: coordenadas, jaques y capturas, juego a ciegas.
- **Logros** y una tarjeta de resultados para compartir como imagen.
- **A tu gusto**: tema oscuro y claro, cinco tableros, tres juegos de piezas. Búsqueda rápida con Ctrl+K.
- **Teclado y lector de pantalla** también en el tablero.
- **Jugar con un amigo** por enlace, con reloj, tablas, revancha y análisis. Los navegadores se conectan directamente mediante [PeerJS](https://peerjs.com) (MIT); el sitio no tiene servidor propio.
- **Análisis de tus partidas** de Lichess, Chess.com o un PGN: los errores y la jugada en la que acabó la teoría.
- **Tu repertorio**: variantes y notas, importación y exportación de PGN.
- **Medio juego y finales**: ejemplos comentados y luego práctica, también contra el ordenador.
- **1031 ejercicios** de partidas reales, según tu nivel, y un modo de 3 minutos.
- **Resultados**: gráfica de puntuación, temas débiles y traslado del progreso en un archivo.
- **Funciona sin internet** y se instala en el móvil como una aplicación.
- **Dibujo en el tablero**: con el botón derecho o con el lápiz en pantallas táctiles.
- **Iconos de calidad**, de brillante a error grave: en todas las jugadas posibles del tablero libre, en tus jugadas contra el ordenador y en el análisis de partidas, con la respuesta esperada.
- **Sonidos** de jugadas, capturas, jaques y respuestas, con un botón para desactivarlos.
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
