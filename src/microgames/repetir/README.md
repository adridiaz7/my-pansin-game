# Coro de culos

Imprevisto (GDD §6.7, desde el día 6). Cuatro culos cantan una melodía a pedos y hay que repetirla tocándolos en el mismo orden.

**Para jugarlo:** `npm run dev` y abre `?microgame=repetir&difficulty=1`. También admite `variant`, `speed`, `seed` y `rush=1`.

## Controles

Solo puntero (ratón o dedo). No usa el botón de acción.

| Acción | Efecto |
|---|---|
| Tocar un culo cuando han acabado | Si es el que toca, canta y se sigue; si no, fallo. |
| Tocar mientras cantan | Nada: ni acierta ni castiga. |
| No tocar | Fallo al agotarse el tiempo. |

## Variantes

| `variant` | Qué pasa |
|---|---|
| 0 | Nadie se mueve. |
| 1 | Uno desafina y, al acabar la canción, cambia de sitio con otro. Se le reconoce por el calzoncillo. |

## Dificultades

| Dificultad | Duración | Notas | Fallos que se perdonan |
|---|---|---|---|
| 1 | 7 s | 3 | 1 |
| 2 | 7 s | 4 | 1 |
| 3 | 6,3 s | 5 | 0 |

Cada nota dura un 10 % del tiempo. Nunca salen dos iguales seguidas.

Con el ritmo al máximo (×1,6, solo niveles 1 y 2) todo se encoge en proporción, y el bot lo sigue ganando.

## Sonidos

`culo1` a `culo4` (de grave a agudo), `culo5` (el que desafina) y `error`.

## Assets

La nube es de `aguantar`. Los cuatro cantantes son de las fichas `tools/objetos/repetir_*.mjs`.

## Con apagón

Luz: Fija en el centro, 560 px (`BLACKOUT.fixed`): cantan los cuatro.

## Archivos

- `logic.ts`: reglas, sin Phaser. Tests en `logic.test.ts`.
- `bot.ts`: cómo gana el bot; lo usan los tests de reglas y el de contrato.
- `view.ts`: dibuja según la lógica.
- `index.ts`: contrato, sobre `../pointerGame.ts`.
