# Papel, por favor

Imprevisto (GDD §6.7, desde el día 2). Pansin pide papel a gritos: hay que girar el rollo en círculos, sin ir tan deprisa que se rompa.

**Para jugarlo:** `npm run dev` y abre `?microgame=desenrollar&difficulty=1`. También admite `variant`, `speed`, `seed` y `rush=1`.

## Controles

Solo puntero (ratón o dedo). No usa el botón de acción.

| Acción | Efecto |
|---|---|
| Girar el dedo alrededor del rollo, en el sentido que sea | Sale papel. Deshacer lo girado lo enrolla otra vez. |
| Ir más deprisa de lo que aguanta | Se tensa (aro rojo); tensado del todo, se rompe y se pierde. |
| Frenar o soltar | Se destensa en menos de medio segundo. |
| No tocar | Fallo al agotarse el tiempo. |

## Variantes

| `variant` | Qué pasa |
|---|---|
| 0 | Papel normal. |
| 1 | De una capa: aguanta un 25 % menos de velocidad y pide una vuelta menos. |

## Dificultades

| Dificultad | Duración | Vueltas | Aguanta (vueltas/s) | Tarda en romperse |
|---|---|---|---|---|
| 1 | 6 s | 4 | 2,4 | 0,50 s |
| 2 | 6 s | 5 | 2,2 | 0,42 s |
| 3 | 5,4 s | 5,5 | 2,0 | 0,34 s |

La última columna, yendo un 50 % más deprisa de lo que aguanta.

Con el ritmo al máximo (×1,6, solo niveles 1 y 2) todo se encoge en proporción, y el bot lo sigue ganando.

## Sonidos

`agitar` (cada media vuelta), `rasgar` (se rompe) y `encontrar` (acierto).

## Assets

El rollo y Pansin en el trono son sprites del juego (`assets/sprites`).

## Con apagón

Luz: Grande y con el dedo (`BLACKOUT.wide`).

## Archivos

- `logic.ts`: reglas, sin Phaser. Tests en `logic.test.ts`.
- `bot.ts`: cómo gana el bot; lo usan los tests de reglas y el de contrato.
- `view.ts`: dibuja según la lógica.
- `index.ts`: contrato, sobre `../pointerGame.ts`.
