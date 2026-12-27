# Baguette a la fuga (`saltar`)

Imprevisto (desde el día 7). Una baguette con patas corre y hay que tocar para que salte los charcos
marrones. A mitad de partida se sube a un monociclo. Dos caídas y se pierde.

**Para jugarlo:** `npm run dev` y abre `?microgame=saltar&difficulty=1`. También admite `variant`, `speed`,
`seed` y `rush=1`.

## Controles

| Acción | Efecto |
|---|---|
| Toque o clic en la zona, botón o Espacio | Salta. |
| Un toque de más en el aire | Se perdona. |
| Dos o más toques en el aire, o saltar sin charco | Aterriza despatarrada y no puede saltar en 0,55 s. |
| Tocar mientras está despatarrada | La espera vuelve a empezar. |
| Tocar en los 0,15 s siguientes a aterrizar | Se pierde, sin castigo. |
| No tocar | Cae dos veces y se pierde. |

Esos castigos existen para que no se gane machacando ni tocando a ritmo fijo sin mirar. Un test lo mide: a
velocidad normal, el mejor ritmo ciego gana menos de la mitad de las veces.

## Variantes

Los charcos cambian de ritmo; el salto y el monociclo son iguales en las dos.

| `variant` | Charcos |
|---|---|
| 0 | Repartidos, con hueco entre ellos. |
| 1 | Retortijones: dos casi pegados y después, calma. |

## Dificultades

| Dificultad | Duración | Charcos | Salto | Margen para tocar | Suelo |
|---|---|---|---|---|---|
| 1 | 6 s | 3 | 0,60 s | 0,45 s | 320 px/s |
| 2 | 6 s | 3 | 0,56 s | 0,36 s | 360 px/s |
| 3 | 5,4 s | 4 | 0,52 s | 0,28 s | 400 px/s |

El salto y el margen no se encogen con la prisa: si no caben todos los charcos, hay menos (mínimo 2). En el
monociclo el suelo corre un 15 % más: los charcos entran más tarde en pantalla, pero el salto es el mismo.

**Puntos:** 100 sin caídas y 60 con una.

## Sonidos

`saltar` (saltar y subirse al monociclo), `chof` (caída), `plaf` (despatarrada) y `pasos` (carrera).

## Assets

Imágenes propias en `assets/`, que salen de las fichas `tools/objetos/saltar_*.mjs` con
`node tools/comic.mjs --objeto=<nombre> src/microgames/saltar/assets`.

La barra en sus cuatro gestos, la zapatilla y el monociclo, que se arma con la rueda y el sillín. Las piernas, el
suelo y las burbujas de los charcos van por código.
