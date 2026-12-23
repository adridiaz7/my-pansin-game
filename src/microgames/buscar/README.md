# ¡Busca!

Imprevisto (GDD §6.7): encontrar las gafas de la abuela entre un montón de trastos. La abuela, en un lado, piensa
en sus gafas (rojas, de gata, con cadenita dorada): así se sabe qué buscar sin texto.

**Para jugarlo:** `npm run dev` y abre `?microgame=buscar&difficulty=1`. También admite `variant`, `speed`, `seed`
y `rush=1`.

## Controles

Solo puntero (ratón o dedo). No usa el botón de acción. Manda el primer dedo que toca.

| Acción | Efecto |
|---|---|
| Tocar las gafas buenas | Acierto. La abuela se las pone. |
| Tocar sin arrastrar el bulto bueno (variante 1) | No castiga: el bulto da un tirón para enseñar el gesto. |
| Tocar gafas impostoras, otro trasto o el suelo | Error: se rompe un corazón y los toques se ignoran 0,4 s. |
| Arrastrar un trasto (variante 1) | Desde 60 px, lo aparta. Menos, vuelve a su sitio. No es error. |
| Tocar el rincón de la abuela | Nada. |
| No tocar | Fallo al agotarse el tiempo: la abuela se pone dos huevos fritos. |

## Variantes

| `variant` | Qué pasa |
|---|---|
| 0 | Revoltijo: las gafas asoman por detrás de un trasto, igual que las impostoras. |
| 1 | Destapa: están tapadas del todo. Asoman varias patillas; la buena es roja con cadenita. Unas flechas indican que ese bulto se arrastra. |

## Dificultades

| Dificultad | Duración | Trastos | Impostoras (v0) | Gafas a la vista (v0) | Patillas (v1) | Se pierde al error |
|---|---|---|---|---|---|---|
| 1 | 6,0 s | 14 + 8 | 2 | 50 % | 2 | 3.º |
| 2 | 5,1 s | 17 + 12 | 3 | 45 % | 3 | 3.º |
| 3 | 4,2 s | 20 + 12 | 4 | 40 % | 4 | 2.º |

En "Trastos", el segundo número son los del fondo: van debajo, en sombra, y nunca esconden nada. Los trastos
llevan colores apagados para que destaquen las gafas. Unas de las impostoras son siempre rojas como las buenas,
pero **sin cadenita**: con mirar el color no basta.

**Puntos:** 100, menos 25 por error.

## Sonidos

`encontrar`, `error` y `apartar`. Todavía no se oyen.

## Assets

Ninguno: todo se dibuja por código (`items.ts`). Imágenes pendientes: la abuela en tres estados (entornando los
ojos, ojazos con gafas, huevos fritos), las gafas buenas, cuatro impostoras y diez trastos (pato, gato, dentadura,
calzoncillo, pez, orinal, calcetín, despertador, queso y cactus).

## Archivos

- `logic.ts`: reglas, reparto del montón y zonas tocables, sin Phaser. Tests en `logic.test.ts`.
- `items.ts`: el dibujo de cada trasto y de cada par de gafas. Es lo que se sustituye al llegar las imágenes.
- `view.ts`: coloca y anima según la lógica.
- `index.ts`: contrato y bot.
