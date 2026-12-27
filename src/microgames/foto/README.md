# Foto de familia

Imprevisto (GDD §6.7, desde el día 6). Tres clientes posan fatal casi todo el rato: hay que disparar cuando salen bien los tres.

**Para jugarlo:** `npm run dev` y abre `?microgame=foto&difficulty=1`. También admite `variant`, `speed`, `seed` y `rush=1`.

## Controles

Solo puntero (ratón o dedo). No usa el botón de acción.

| Acción | Efecto |
|---|---|
| Tocar con los tres sonriendo | Acierto. |
| Tocar en otro momento | Gasta una foto; sin fotos, se pierde. |
| Tocar durante el flash (0,35 s) | Nada. |
| No tocar | Fallo al agotarse el tiempo. |

## Variantes

| `variant` | Qué pasa |
|---|---|
| 0 | Solo los tres. |
| 1 | Pansin se cuela por detrás sin pantalones, a veces justo cuando los demás posan bien. |

## Dificultades

| Dificultad | Duración | Ocasiones buenas | Dura cada una | Fotos |
|---|---|---|---|---|
| 1 | 7 s | 3 | 1,05 s | 3 |
| 2 | 7 s | 3 | 0,84 s | 3 |
| 3 | 6,3 s | 2 | 0,63 s | 2 |

Malas poses: distraído (puntos suspensivos), enfadado y pedo (nube).

Con el ritmo al máximo (×1,6, solo niveles 1 y 2) todo se encoge en proporción, y el bot lo sigue ganando.

## Sonidos

`foto` (disparo) y `aire` (pedo).

## Assets

Los clientes son los de la tienda en mayor (`node tools/comic.mjs abuela <carpeta> --aumento=1.7`, y a WebP); Pansin es un sprite del juego; el calzoncillo es de `abanicar` y la nube, de `aguantar`.

## Con apagón

Luz: Fija en el centro, 540 px (`BLACKOUT.fixed`).

## Archivos

- `logic.ts`: reglas, sin Phaser. Tests en `logic.test.ts`.
- `bot.ts`: cómo gana el bot; lo usan los tests de reglas y el de contrato.
- `view.ts`: dibuja según la lógica.
- `index.ts`: contrato, sobre `../pointerGame.ts`.
