# Barba de moho

Imprevisto (GDD §6.7, desde el día 2). A un pan le ha salido barba de moho: se quita frotando, sin pasarle la hoja por la boca.

**Para jugarlo:** `npm run dev` y abre `?microgame=afeitar&difficulty=1`. También admite `variant`, `speed`, `seed` y `rush=1`.

## Controles

Solo puntero (ratón o dedo). No usa el botón de acción.

| Acción | Efecto |
|---|---|
| Arrastrar por la barba | Va quitando los mechones por los que pasa; hace falta más de una pasada. |
| Pasar por la boca | Corte. Con tres (dos en el nivel 3) se pierde; mientras le escuece, medio segundo, no cuenta otro. |
| No tocar | Fallo al agotarse el tiempo. |

## Variantes

| `variant` | Qué pasa |
|---|---|
| 0 | Se queda quieto. |
| 1 | Tiene cosquillas: se mueve de lado a lado. |

## Dificultades

| Dificultad | Duración | Mechones | Frote por mechón | Cortes para perder | Vaivén (v1) |
|---|---|---|---|---|---|
| 1 | 6 s | 10 | 81 px | 4 | 26 px cada 1,7 s |
| 2 | 6 s | 14 | 90 px | 3 | 36 px cada 1,4 s |
| 3 | 5,4 s | 18 | 100 px | 3 | 46 px cada 1,15 s |

Con el ritmo al máximo (×1,6, solo niveles 1 y 2) todo se encoge en proporción, y el bot lo sigue ganando.

## Sonidos

`corte` (mechones) y `error` (corte en la boca).

## Assets

El pan en sus cuatro gestos, el moho y la navaja, de las fichas `tools/objetos/afeitar_*.mjs`. Los cortes y los contadores van por código.

## Con apagón

Luz: Grande y con el dedo (`BLACKOUT.wide`).

## Archivos

- `logic.ts`: reglas, sin Phaser. Tests en `logic.test.ts`.
- `bot.ts`: cómo gana el bot; lo usan los tests de reglas y el de contrato.
- `view.ts`: dibuja según la lógica.
- `index.ts`: contrato, sobre `../pointerGame.ts`.
