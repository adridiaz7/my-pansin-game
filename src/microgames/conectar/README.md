# Fontanería fina

Imprevisto (GDD §6.7, desde el día 4). Girar los tramos de tubería para que lo del váter llegue a la alcantarilla y no a la tarta.

**Para jugarlo:** `npm run dev` y abre `?microgame=conectar&difficulty=1`. También admite `variant`, `speed`, `seed` y `rush=1`.

## Controles

Solo puntero (ratón o dedo). No usa el botón de acción.

| Acción | Efecto |
|---|---|
| Tocar un tramo | Gira un cuarto de vuelta a la derecha. |
| Todos bien puestos | Acierto al momento, sin esperar a que baje. |
| Lo marrón llega a un tramo mal puesto | Se sale y se pierde. Un tramo con marrón dentro ya no gira. |
| No tocar | Fallo cuando llega al primer tramo. |

## Variantes

| `variant` | Qué pasa |
|---|---|
| 0 | Las tuberías se quedan como se las deja. |
| 1 | Una se afloja y se gira sola, una vez, siempre con tiempo de volver a ponerla. |

## Dificultades

| Dificultad | Duración | Tramos | Toques por codo | Llega al primero |
|---|---|---|---|---|
| 1 | 7 s | 4 | 1 o 2 | 2,9 s |
| 2 | 7 s | 5 | 1 o 2 | 2,9 s |
| 3 | 6,3 s | 6 | de 1 a 3 | 2,6 s |

Un tramo recto se arregla siempre con un toque. Al empezar están todos mal.

Con el ritmo al máximo (×1,6, solo niveles 1 y 2) todo se encoge en proporción, y el bot lo sigue ganando.

## Sonidos

`encajar` (cada giro), `abierta` (se afloja), `rebosar` (se sale) y `chorro` (acierto).

## Assets

El váter y la mancha son de `trile`, y la tarta, de `proteger`. Los tubos y la alcantarilla, de las fichas `tools/objetos/conectar_*.mjs`; lo marrón va por código, porque avanza.

## Con apagón

Luz: Fija en el centro, 540 px (`BLACKOUT.fixed`).

## Archivos

- `logic.ts`: reglas, sin Phaser. Tests en `logic.test.ts`.
- `bot.ts`: cómo gana el bot; lo usan los tests de reglas y el de contrato.
- `view.ts`: dibuja según la lógica.
- `index.ts`: contrato, sobre `../pointerGame.ts`.
