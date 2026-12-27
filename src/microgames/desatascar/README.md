# Glu, glu

Imprevisto (GDD §6.7, desde el día 4). El váter está atascado: hay que bombear arriba y abajo hasta que salga lo que lo atasca. Si se para, se vuelve a hundir. *(Rehecho el 2026-12-26: el medidor de presión no se entendía.)*

**Para jugarlo:** `npm run dev` y abre `?microgame=desatascar&difficulty=1`. También admite `variant`, `speed`, `seed` y `rush=1`.

## Controles

Solo puntero (ratón o dedo). No usa el botón de acción.

| Acción | Efecto |
|---|---|
| Bajar el dedo 45 px y volver a subirlo | Un bombeo: el atasco asoma un poco más y sube la barra verde. |
| Parar | El atasco se hunde poco a poco. |
| No tocar | Fallo al agotarse el tiempo. |

## Variantes

| `variant` | Qué pasa |
|---|---|
| 0 | Un atasco normal. |
| 1 | Es un enano y se agarra: a ratos se hunde de golpe. Al final sale volando. |

## Dificultades

| Dificultad | Duración | Bombeos sin parar | Se hunde por segundo | Tirón (v1) |
|---|---|---|---|---|
| 1 | 6 s | 6 | 5 % | 10 % |
| 2 | 6 s | 7 | 6 % | 12 % |
| 3 | 5,4 s | 8 | 8 % | 14 % |

Con el ritmo al máximo (×1,6, solo niveles 1 y 2) todo se encoge en proporción, y el bot lo sigue ganando.

## Sonidos

`plop` (bombeo), `empujon` (tirón del enano) y `chorro` (sale).

## Assets

Váter y mancha son de `trile`; el enano es un sprite del juego. El desatascador, suelto y chafado, es de las fichas `tools/objetos/desatascar_*.mjs`. La flecha y la barra van por código.

## Con apagón

Luz: Fija en el centro, 360 px (`BLACKOUT.fixed`): hay que ver el váter y la flecha a la vez.

## Archivos

- `logic.ts`: reglas, sin Phaser. Tests en `logic.test.ts`.
- `bot.ts`: cómo gana el bot; lo usan los tests de reglas y el de contrato.
- `view.ts`: dibuja según la lógica.
- `index.ts`: contrato, sobre `../pointerGame.ts`.
