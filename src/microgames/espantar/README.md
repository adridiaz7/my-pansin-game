# ¡Espanta! (`espantar`)

Imprevisto (GDD §6.7): unas palomas de ojos desquiciados marchan hacia un pan aterrado y hay que darles un
manotazo antes de que piquen. Cada una sale volando, se estampa contra el cristal y resbala. Si una llega, echa
la cabeza atrás (aviso) y pica: se traga el pan y se le queda la forma en la barriga.

**Para jugarlo:** `npm run dev` y abre `?microgame=espantar&difficulty=1&variant=1`.

## Controles

| Acción | Efecto |
|---|---|
| Tocar o hacer clic en una paloma | Manotazo. Si se solapan, a la que antes va a picar. |
| Tocar donde no hay ninguna | Manotazo al aire: la mano tarda 250 ms en volver y resta puntos. |
| Tocar a la gorda mientras está atontada | No cuenta. |

No usa el botón de acción. Valen dos dedos.

- **Acierto:** espantar todas las que atacan.
- **Fallo:** que una pique, o tocar dos veces a la mensajera (la primera solo avisa: "¡ESA NO!"). Sin tocar nada, se pierde.
- **Puntos:** 50, más hasta 50 por el tiempo que sobre, menos 8 por manotazo al aire o por el aviso de la mensajera; como mínimo 40.

## Variantes

| `variant` | Qué pasa |
|---|---|
| 0 | La marcha: llegan por los dos lados, un manotazo cada una. |
| 1 | La gorda: una enorme (más lenta) aguanta varios golpes; cada uno la hace retroceder y la atonta 350 ms. |
| 2 | La mensajera: una paloma blanca con gorra y carta anónima cruza entre las demás. No se toca: al primer toque avisa y se queda atontada 0,6 s; al segundo, se pierde. |

## Dificultades

| Dificultad | Duración | Palomas (una cada) | Camino hasta el pan | Aviso | Radio táctil | Golpes a la gorda |
|---|---|---|---|---|---|---|
| 1 | 6 s | 4 (0,8 s) | 2,4 s | 0,4 s | 60 px | 2 |
| 2 | 5,1 s | 6 (0,5 s) | 1,8 s | 0,35 s | 52 px | 3 |
| 3 | 4,2 s | 7 (0,4 s) | 1,4 s | 0,3 s | 48 px | 4 |

En la variante 1, la gorda ocupa el sitio de dos. Si al subir `speed` hay menos tiempo, los tiempos se encogen
en la misma proporción. Los números están juntos al principio de `logic.ts`.

## Sonidos

`zureo` (aparece una paloma), `plaf` (manotazo), `aire` (manotazo fallido), `picotazo` y `suspiro` (ganar).
Aún no suenan.

## Assets

En `assets/`, generados con `tools/comic.mjs --objeto=<nombre>`: paloma andando (2 pasos), apuntando y tras el
golpe; la gorda; la mensajera; la glotona; el pan y la mano. La cara del pan, las plumas, la carta que sale volando
y los efectos se dibujan por código. La glotona es provisional: no se nota lo bastante que se ha tragado el pan.

Las onomatopeyas están en `es.espantar`.
