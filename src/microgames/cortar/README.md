# ¡Corta!

Una hogaza con cara sobre la tabla: hay que trazar un cuchillazo sobre cada marca antes de que se acabe el tiempo.
Producto: `pan_rebanadas` (es el pedido entero).

## Controles
Solo puntero (ratón o dedo). No usa el botón de acción. Manda el primer dedo que toca.

## Qué es un corte
- Solo cuentan los tramos que van dentro de la tolerancia de la marca y con menos de 35° de desvío, en cualquier sentido.
- La marca se corta al cubrir el 70 %. Los surcos se conservan: vale en dos veces. Sin velocidad mínima ni máxima.
- **Corte malo:** al soltar, el trazo ha recorrido 60 px sobre el pan sin seguir ninguna marca. Un toque suelto no penaliza.
- Un trazo cancelado por el sistema no cuenta. Si el pan salta durante un trazo, ese trazo no puede ser corte malo.
- Puntuación: 100, menos hasta 20 por desviación y 20 por cada corte malo.

## Variantes
| `variant` | Qué pasa |
|---|---|
| 0 | Marcas verticales, pan quieto. |
| 1 | Marcas inclinadas 30°, a un lado u otro. |
| 2 | Pan saltarín: tiene patas y salta de sitio. |

## Dificultades
La duración base es de 4 s (`MICROGAME.durationByDifficulty`: 4,0 / 4,0 / 3,6 s).

| Dificultad | Cortes | Tolerancia a cada lado | Se pierde al error | Quieto entre saltos |
|---|---|---|---|---|
| 1 | 3 | 44 px | 3.º | 900 ms |
| 2 | 4 | 38 px | 3.º | 750 ms |
| 3 | 5 | 32 px | 2.º | 600 ms |

## Archivos y assets
- `logic.ts`: reglas y geometría, sin Phaser, en coordenadas de la zona. Tests en `logic.test.ts`.
- `view.ts`: dibujo. `index.ts`: contrato y bot.
- Imágenes en `assets/` (salen de `tools/objetos`, con `tools/comic.mjs`): `hogaza.webp`, `tabla.webp` y `cuchillo.webp`.
- Suenan cada rebanada y cada corte malo. Pendiente: el saltito.

## Cómo se dibuja
- **Trozos:** cada uno es una textura propia, pintada en un lienzo al haber un corte: la hogaza recortada por
  la línea del corte, con su miga y su tinta. Después solo se mueve y gira.
- **Hogaza:** se achata a 0,87 para acercarse a los 210 px de alto de la lógica (sobresale unos 5 px por lado).
- **Marcas:** rojas y desfilando, para no confundirse con los tajos claros del pan. Se recortan a la silueta;
  se ve siempre al menos el 78 % de cada una y la lógica pide recorrer el 70 %. Si se regenera la imagen,
  hay que comprobarlo de nuevo.
- **Por código:** cara, patas, marcas, surcos, tajos, estela, migas y la miga de cada rebanada.
- `destroy()` retira también las texturas.
