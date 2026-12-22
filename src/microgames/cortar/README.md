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
La duración base es de 4 s (`MICROGAME.durationByDifficulty`: 4,0 / 3,4 / 2,8 s).

| Dificultad | Cortes | Tolerancia a cada lado | Se pierde al error | Quieto entre saltos |
|---|---|---|---|---|
| 1 | 3 | 44 px | 3.º | 900 ms |
| 2 | 4 | 38 px | 3.º | 750 ms |
| 3 | 5 | 32 px | 2.º | 600 ms |

## Archivos y assets
- `logic.ts`: reglas y geometría, sin Phaser, en coordenadas de la zona. Tests en `logic.test.ts`.
- `view.ts`: dibujo. `index.ts`: contrato y bot.
- Assets: ninguno; todo por código con la paleta. Pendientes: hogaza, cuchillo de sierra, tabla y sonidos (cuchillazo, rebanada, error, saltito).
