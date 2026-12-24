# Payaso vengativo (`esquivar`)

Imprevisto, desde el día 5. Un payaso te tira tartas y tienes que apartar la cara. La última pasa de largo,
da la vuelta y regresa: si la esquivas, se la come él.

**Para jugarlo:** `npm run dev` y abre `?microgame=esquivar&difficulty=1`. Admite `variant`, `speed`,
`seed` y `rush=1`.

## Controles

Puntero o teclado. No usa el botón de acción. Solo cuenta la posición horizontal: la cara se mueve a una altura
fija y debajo queda sitio para el dedo.

| Acción | Efecto |
|---|---|
| Mover el ratón (sin pulsar) o arrastrar el dedo | La cara va hacia ahí, a 700 px/s como mucho. |
| Flechas ← → o A y D | La cara va hacia ese lado mientras se mantienen. |
| No tocar | La primera tarta te da. |

## Cómo se juega

1. El payaso levanta la tarta (aviso). Una marca **amarilla** te sigue.
2. La lanza. La marca se pone **roja** y ya no se mueve, y la tarta va recta hacia ella: apártate.
3. La última (rosa y con cara) pasa y gira (marca amarilla otra vez) y vuelve recta (roja).

La tarta **no corrige en el aire**: así se jugó al principio y se sentía raro.

**Puntos:** de 50 (la más justa por los pelos) a 100 (todas con 100 px de sobra).

## Variantes

| `variant` | Diferencia |
|---|---|
| 0 | Tartas seguidas y la de vuelta. |
| 1 | Igual, pero antes de una hace como que la tira y no la tira (0,3 s). |

## Dificultades

| Dificultad | Duración | Tartas | Aviso | Vuelo | Giro + regreso | Te da a menos de |
|---|---|---|---|---|---|---|
| 1 | 5,5 s | 2 | 0,95 s | 0,5 s | 0,57 + 0,5 s | 95 px |
| 2 | 5,5 s | 3 | 0,76 s | 0,46 s | 0,48 + 0,46 s | 105 px |
| 3 | 4,95 s | 3 | 0,61 s | 0,43 s | 0,39 + 0,43 s | 115 px |

Si sube `speed`, todo se encoge en proporción **menos el vuelo y el regreso**: lo que se tarda en
reaccionar no cambia. En hora punta se dibuja al 90 %.

## Jugar sin mirar

El payaso apunta adonde estás justo al lanzar, así que quedarse quieto o en una esquina no gana nunca. Menearse a ciegas gana de
media un 17 % de las veces, y algún ritmo exacto llega al 86 %. Lo mide `logic.test.ts`. Hubo un «mareo» que
lo bajaba al 4 %, pero castigaba a quien se movía deprisa y el autor lo quitó.

## Sonidos

`plop` (levanta la tarta o amaga), `aire` (la lanza, vuelve), `chof` (se estrella en el suelo) y `plaf`
(tartazo). Faltarían una risa de payaso, un bocinazo y un silbido para la que vuelve.

## Assets

En `assets/`: las cuatro poses del payaso, las cuatro caras del aprendiz y las dos tartas, sacadas de
`ref/objetos/` con las fichas de `tools/objetos/`. La nata que salpica, la marca y el contador se dibujan por
código. En el amago el payaso se ríe: es lo que lo distingue de un lanzamiento.

## Archivos

`logic.ts` (reglas y piloto del bot), `logic.test.ts`, `view.ts` (dibujo) e `index.ts` (contrato).
