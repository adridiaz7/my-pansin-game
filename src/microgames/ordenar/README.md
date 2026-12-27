# La colada de Pansin

Imprevisto (GDD §6.7, desde el día 4). Ordenar los calzoncillos tendidos de más limpio (izquierda) a peor (derecha).

**Para jugarlo:** `npm run dev` y abre `?microgame=ordenar&difficulty=1`. También admite `variant`, `speed`, `seed` y `rush=1`.

## Controles

Solo puntero (ratón o dedo). No usa el botón de acción.

| Acción | Efecto |
|---|---|
| Arrastrar uno | Cambia de sitio; los demás le hacen hueco. |
| Soltar con todos en orden | Acierto. |
| No tocar | Fallo al agotarse el tiempo. |

## Variantes

| `variant` | Qué pasa |
|---|---|
| 0 | Se quedan como están. |
| 1 | Uno tiembla y se mancha: pasa a ser el peor de todos. |

## Dificultades

| Dificultad | Duración | Calzoncillos | Hay que mover, como poco |
|---|---|---|---|
| 1 | 8 s | 4 | 1 |
| 2 | 8 s | 4 | 2 |
| 3 | 7,2 s | 5 | 2 |

Cada grado de suciedad es una mancha más y la tela más oscura, de blanca a marrón: se ordenan de un vistazo, sin contar.

Con el ritmo al máximo (×1,6, solo niveles 1 y 2) todo se encoge en proporción, y el bot lo sigue ganando.

## Sonidos

`coger`, `apartar` (soltar) y `chof` (se mancha).

## Assets

El calzoncillo es de `abanicar`, la mancha de `trile` y la nube de `aguantar`. No necesita imágenes nuevas.

## Con apagón

Luz: Fija en el centro, 560 px (`BLACKOUT.fixed`): hay que ver toda la cuerda.

## Archivos

- `logic.ts`: reglas, sin Phaser. Tests en `logic.test.ts`.
- `bot.ts`: cómo gana el bot; lo usan los tests de reglas y el de contrato.
- `view.ts`: dibuja según la lógica.
- `index.ts`: contrato, sobre `../pointerGame.ts`.
