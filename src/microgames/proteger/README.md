# ¡Protege! (`proteger`, Paraguas heroico)

La tubería del baño escupe salpicones hacia la tarta. El paraguas gira a su alrededor como un escudo y hay
que ponerlo delante. Es un imprevisto: no sabe qué producto se está preparando.

**Para jugarlo:** `npm run dev` y abre `?microgame=proteger&difficulty=2&variant=1`.

## Controles

Solo puntero (ratón o dedo). No usa el botón de acción. Manda el primer dedo que toca.

| Acción | Efecto |
|---|---|
| Mover el ratón, o arrastrar el dedo | El paraguas apunta hacia donde está el puntero respecto a la tarta. |
| Ponerlo por debajo de la tarta | Cuenta como en un espejo: solo importa a qué lado está. |
| Ponerlo encima de la tarta | El paraguas se queda como estaba. |
| Tocar o hacer clic | Arregla el paraguas si está del revés. |

- **Acierto:** llegan todos los salpicones con una mancha como mucho. 100 puntos sin manchas y 70 con una.
- **Fallo:** la segunda mancha.

## Variantes

| `variant` | Diferencia |
|---|---|
| 0 | Salpicones sueltos. |
| 1 | Una ráfaga avisada le da la vuelta al paraguas: no para nada hasta que se toca. |

## Dificultades

| Dificultad | Duración | Salpicones | Boquillas | Cubre a cada lado | Vuelo | Para arreglarlo |
|---|---|---|---|---|---|---|
| 1 | 5,5 s (acaba hacia los 3,7) | 3 | 3 | 28° | 1,15 s | 0,9 s |
| 2 | 5,5 s | 5 | 5 | 23° | 1 s | 0,75 s |
| 3 | 4,95 s | 6 | 5 | 19° | 0,85 s | 0,65 s |

Si al subir `speed` los salpicones quedaran a menos de 0,6 s, sale uno menos (mínimo 3).

## Justicia

- El paraguas gira hasta 540° por segundo; entre dos salpicones nunca se piden más de 300° por segundo.
- El sorteo de boquillas se repite hasta que un paraguas quieto, en cualquier ángulo, no pueda ganar.
- Dando vueltas sin mirar, y tocando a la vez, se gana como mucho un 13 % de las veces en dificultad 1,
  un 3 % en la 2 y un 1 % en la 3 (2000 semillas, el mejor ritmo de vaivén).

## Archivos, sonidos y assets

`logic.ts` (reglas, en ángulos: no dependen del tamaño de la zona), `view.ts` (dibujo) e `index.ts`
(contrato y bot). Sonidos: `banoPansin`, `plop`, `rebosar`, `aire` y `plaf`. Imágenes en `assets/` (la puerta, el paraguas del derecho y del
revés, y la tarta feliz y asustada), de las fichas `tools/objetos/proteger_*.mjs`; la cañería y el chorro van por código; su boca es una imagen.
