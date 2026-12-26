# ¡Busca!

Imprevisto (GDD §6.7): encontrar lo que ha perdido un personaje entre un montón de trastos. El personaje, en un
lado, piensa en su objeto: así se sabe qué buscar sin texto. Cada partida sortea el objeto, así que puede salir
varias veces en un día sin ser siempre lo mismo.

| Objeto | Quién lo busca | En qué se reconoce | Imitación casi igual | Otras imitaciones | Al fallar se apaña con |
|---|---|---|---|---|---|
| Gafas | Abuela | La cadenita dorada | Sin cadenita | De buceo, de broma y monóculo | Dos huevos fritos |
| Dentadura | Abuela | El diente de oro | Sin diente de oro | Labios, armónica y colmillos | Una mazorca |
| Rosario | Monja | La cruz | Sin cruz | Perlas, salchichas y pretzel | Una ristra de salchichas |
| Máscara | Luchador | Azul con llamas doradas | Con los colores al revés | Calzoncillo, antifaz de dormir y antifaz negro | Un calzoncillo |

La casi igual sale siempre. El trasto que se confundiría con el objeto (la dentadura apagada, el calzoncillo) no
sale en su partida.

**Para jugarlo:** `npm run dev` y abre `?microgame=buscar&difficulty=1`. También admite `variant`, `speed`, `seed`
y `rush=1`.

## Controles

Solo puntero (ratón o dedo). No usa el botón de acción. Manda el primer dedo que toca.

| Acción | Efecto |
|---|---|
| Tocar el objeto bueno | Acierto. El personaje se lo pone. |
| Tocar sin arrastrar el bulto bueno (variante 1) | No castiga: el bulto da un tirón para enseñar el gesto. |
| Tocar una imitación, otro trasto o el suelo | Error: se rompe un corazón y los toques se ignoran 0,4 s. |
| Arrastrar un trasto (variante 1) | Desde 60 px, lo aparta. Menos, vuelve a su sitio. No es error. |
| Tocar el rincón del personaje | Nada. |
| No tocar | Fallo al agotarse el tiempo: el personaje se apaña con otra cosa. |

## Variantes

| `variant` | Qué pasa |
|---|---|
| 0 | Revoltijo: el objeto asoma por detrás de un trasto, igual que las imitaciones. |
| 1 | Destapa: está tapado del todo. Sobresalen varias puntas; la buena lleva el mismo detalle que el objeto. Unas flechas indican que ese bulto se arrastra. |

## Dificultades

| Dificultad | Duración | Trastos | Imitaciones (v0) | Objeto a la vista (v0) | Puntas (v1) | Se pierde al error |
|---|---|---|---|---|---|---|
| 1 | 7,5 s | 14 + 8 | 2 | 50 % | 2 | 3.º |
| 2 | 6,4 s | 17 + 12 | 3 | 45 % | 3 | 3.º |
| 3 | 5,3 s | 20 + 12 | 4 | 40 % | 4 | 2.º |

En "Trastos", el segundo número son los del fondo: van debajo, en sombra, y nunca esconden nada. Los trastos
llevan colores apagados para que destaque lo que se busca.

**Puntos:** 100, menos 25 por error.

## Sonidos

`encontrar`, `error` y `apartar`. Todavía no se oyen.

## Assets

Las gafas y la dentadura son imágenes (`assets/`), con sus imitaciones y sus remates (huevos fritos y mazorca).
Salen de las dos hojas del autor con `node tools/comic.mjs --objeto=buscar_<nombre> src/microgames/buscar/assets`.
Lo que tienen en común sus fichas está en `tools/objetos/_buscar.mjs`, que retoca la hoja antes del filtro:

| Retoque | Por qué |
|---|---|
| Cadenita engordada | A tamaño de juego medía menos de 2 px. |
| Gafas sin cadenita: la mitad derecha y su espejo | La hoja no la trae. |
| Diente de oro, a un lado y más grande | En el revoltijo solo asoma media dentadura; en el centro quedaba tapado. |
| Dentadura sin oro: el diente blanco de al lado tapa el hueco | La hoja no la trae. |
| Arcadas juntas hasta tocarse las muelas | El conversor solo conserva la pieza más grande. |

Los archivos van al triple de su tamaño en el montón, porque el bocadillo y la cara los enseñan más grandes.
En Destapa, la punta es el extremo de la misma imagen, recortada.

El rosario, la máscara, sus imitaciones, los personajes y los diez trastos siguen dibujados por código.

## Archivos

- `logic.ts`: reglas, reparto del montón y zonas tocables, sin Phaser. Tests en `logic.test.ts`.
- `art.ts`: qué imagen es cada cosa de las gafas y la dentadura, a qué tamaño, hacia dónde mira y su punta.
- `items.ts`: el dibujo de los trastos. `lost.ts`: el del rosario y la máscara. `faces.ts`: el de los personajes.
- `view.ts`: coloca y anima según la lógica.
- `index.ts`: contrato y bot.
