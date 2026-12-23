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
| 1 | 6,0 s | 14 + 8 | 2 | 50 % | 2 | 3.º |
| 2 | 5,1 s | 17 + 12 | 3 | 45 % | 3 | 3.º |
| 3 | 4,2 s | 20 + 12 | 4 | 40 % | 4 | 2.º |

En "Trastos", el segundo número son los del fondo: van debajo, en sombra, y nunca esconden nada. Los trastos
llevan colores apagados para que destaque lo que se busca.

**Puntos:** 100, menos 25 por error.

## Sonidos

`encontrar`, `error` y `apartar`. Todavía no se oyen.

## Assets

Ninguno: todo se dibuja por código. Imágenes pendientes: los personajes en sus tres estados, los cuatro objetos
con sus imitaciones y los diez trastos.

## Archivos

- `logic.ts`: reglas, reparto del montón y zonas tocables, sin Phaser. Tests en `logic.test.ts`.
- `items.ts`: el dibujo de los trastos y de las gafas. `lost.ts`: el de los demás objetos y sus puntas. `faces.ts`:
  el de los personajes. Es lo que se sustituye al llegar las imágenes.
- `view.ts`: coloca y anima según la lógica.
- `index.ts`: contrato y bot.
