# Servir café

Una cafetera sobre una taza grande con una línea marcada: se mantiene pulsado para que caiga café y se suelta
para que el nivel acabe en la línea. Es el paso de la receta del café (`cafe`).

**Para jugarlo:** `npm run dev` y abre `?microgame=servir&difficulty=1&product=cafe`. También admite `variant`,
`speed`, `seed` y `rush=1`.

## Controles

| Acción | Efecto |
|---|---|
| Mantener pulsado, en cualquier punto de la zona | Cae café. |
| Soltar | El chorro aún cae 120 ms y se corta. Entonces se juzga. |

- Nivel dentro de la franja: acierto. Por debajo: no pasa nada, se puede volver a pulsar.
- Si el café pasa de la franja, aunque sea un instante, rebosa y es fallo en el acto.
- Agotar el tiempo es fallo, salvo que ya se haya soltado y el café esté en la franja: el goteo no hace perder.
- Solo cuenta el primer dedo, y los toques anteriores a `start()` no cuentan. Si el sistema cancela el toque,
  el chorro se corta igual.

No usa el botón de acción.

## Variantes

| `variant` | Diferencia |
|---|---|
| 0 | Chorro constante. |
| 1 | La cafetera tose: borbotones flojos (70 %) y fuertes (130 %) que cambian cada 250 ms. Se ve en el grosor del chorro, la aguja, la boquilla y los resoplidos. |

## Dificultades

La línea se sortea entre el 55 y el 85 % de la taza. Llegar a ella de un tirón cuesta entre 1,3 y 2,2 s,
contando el goteo.

| Dificultad | Duración | Alto de la franja |
|---|---|---|
| 1 | 4,5 s | 18 % |
| 2 | 3,8 s | 13 % |
| 3 | 3,15 s | 9 % |

Si la partida dura menos de 3,15 s (la jornada va deprisa), el café cae más rápido en la misma proporción.

**Puntos:** 100 en el centro de la franja y 50 en los bordes.

## Sonidos

| Nombre | Cuándo |
|---|---|
| `llenar` | Sin parar mientras cae el café; sube de tono según se llena la taza. |
| `rebosar` | Al pasarse. |
| `listo` | Al acertar. |

## Assets

Imágenes propias en `assets/`, que salen de las fichas `tools/objetos/servir_*.mjs` con
`node tools/comic.mjs --objeto=<nombre> src/microgames/servir/assets`.

La cafetera, la taza y el vapor. El café, el chorro y las marcas van por código: su forma cambia con lo que se sirve.

## Archivos

| Archivo | Qué contiene |
|---|---|
| `logic.ts` | Las reglas, con todos los números. |
| `logic.test.ts` | Los tests de las reglas. |
| `view.ts` | El dibujo: cafetera, taza, chorro y remates. |
| `index.ts` | Une las dos y cumple el contrato. |
