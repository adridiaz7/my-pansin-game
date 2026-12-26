# ¡Clasifica! (`clasificar`)

Imprevisto (GDD §6.7), «Control de calidad»: salen bollos de uno en uno por una cinta y hay que lanzar cada
uno a su sitio. El bueno al cesto, el quemado a la basura y el que parpadea al váter, donde explota.

**Para jugarlo:** `npm run dev` y abre `?microgame=clasificar&difficulty=1&variant=1`. También admite `speed`,
`seed` y `rush=1`.

## Controles

| Gesto | Efecto |
|---|---|
| Arrastrar 50 px a la izquierda, en cualquier punto de la zona | Al cesto. |
| Arrastrar a la derecha | A la basura. |
| Arrastrar hacia arriba (solo variante 1) | Al váter. |
| Tocar sin arrastrar | Saltito y flechas. No cuenta. |

No hace falta tocar el bollo, así el dedo no lo tapa. El bollo sale al pasar los 50 px, sin esperar a soltar,
y cada pulsación lanza como mucho uno. Con váter, una diagonal hacia arriba entre 35° y 55° no hace nada.
Lo demás cuenta como su lado, salvo los arrastres casi verticales que no apuntan a ningún cubo.

- **Acierto:** clasificarlos todos.
- **Fallo:** un solo bollo al sitio equivocado, o quedarse sin tiempo.
- **Puntos:** 50, más hasta 50 por el tiempo que sobre.

## Cómo se distinguen (sin depender del color)

| Bollo | Señas |
|---|---|
| Bueno | Redondo, liso, sonriente y con mofletes. |
| Quemado | Borde dentado, ojos en X, boca torcida y humo. |
| Que parpadea | Sirena, ojos en espiral, halo que late y la sirena del váter a la vez (2,5 por segundo). |

## Variantes

| `variant` | Qué pasa |
|---|---|
| 0 | Cesto y basura. |
| 1 | Aparece el váter y entre los bollos hay alguno que parpadea (nunca el primero). |

## Dificultades

| Dificultad | Duración | Bollos | Que parpadean | Trampa |
|---|---|---|---|---|
| 1 | 5,5 s | 4 | 1 | Ninguna. |
| 2 | 5,5 s | 5 | 1 | Buenos muy tostados. |
| 3 | 4,95 s | 6 | 2 | Además, quemados con azúcar por encima. |

El siguiente bollo llega 150 ms después del anterior. Los números están juntos al principio de `logic.ts`.
Lanzando al azar se gana, como mucho, 1 de cada 16 veces (dificultad 1, variante 0).

## Sonidos

`coger` (apoyar el dedo), `aire` (lanzar), `encajar` (cesto), `chof` (basura), `plaf` (váter y explosiones),
`error` (equivocarse o sin tiempo) y `suspiro` (ganar).

## Assets

Imágenes propias en `assets/`, que salen de las fichas `tools/objetos/clasificar_*.mjs` con
`node tools/comic.mjs --objeto=<nombre> src/microgames/clasificar/assets`.

El bollo bueno, el tostado, el quemado y el raro; el cesto, el cubo y el váter; el listón y la barra de la cinta. Las etiquetas y las caras
van por código.

## Archivos

`logic.ts` (reglas y números), `logic.test.ts`, `art.ts` (cómo es cada cosa), `view.ts` (dónde está y cómo se
mueve) e `index.ts` (une todo y cumple el contrato).
