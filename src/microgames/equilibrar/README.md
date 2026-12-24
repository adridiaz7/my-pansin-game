# ¡Equilibra! (`equilibrar`)

Con una bandeja se cazan los profiteroles que caen y se apila la torre. La torre va con retraso respecto a la
bandeja: con un tirón se cimbrea y se desparrama. Los profiteroles tienen cara: caen asustados, sudan cuando
la torre está a punto de irse y se ríen si aguanta.

**Para jugarlo:** `npm run dev` y abre `?microgame=equilibrar&difficulty=1&product=torre_profiteroles&variant=1`.

## Controles

Solo puntero (ratón o dedo). No usa el botón de acción. Manda el primer dedo que toca.

| Acción | Efecto |
|---|---|
| Pulsar en cualquier punto y arrastrar | La bandeja se mueve lo mismo que el dedo (relativo, así no la tapa). |
| Mover de golpe | La torre se cimbrea; con 2 pisos o más se puede derrumbar. |
| Soltar | La bandeja se queda donde está. Sin penalización. |

- **Acierto:** atrapar las necesarias y que la torre aguante 0,3 s.
- **Fallo:** derrumbe, no poder llegar ya a la cuenta o quedarse sin tiempo.
- **Puntos:** 100, menos hasta 30 por descentrado y 15 por profiterol caído; como mínimo 40.
- Una pieza descentrada se queda torcida: se asienta el 60 % y deja menos margen de cimbreo.

## Variantes

| `variant` | Diferencia |
|---|---|
| 0 | Solo profiteroles. |
| 1 | Un calcetín sudado se adelanta a un profiterol y cae en su mismo sitio unos 0,4 s antes. Hay que esperar al lado y entrar después: si aterriza encima, derrumbe. |

## Dificultades

| Dificultad | Duración | Atrapar / caen | Margen | Caída visible | Cimbreo máximo |
|---|---|---|---|---|---|
| 1 | 6 s | 3 / 4 | 50 px | 1 s | 70 px |
| 2 | 5,1 s | 4 / 5 | 42 px | 0,85 s | 60 px |
| 3 | 4,2 s | 4 / 4 | 34 px | 0,75 s | 50 px |

Las piezas alternan de lado. Si al subir `speed` quedaran menos de 0,52 s entre una y otra, cae una menos.
En hora punta se dibuja al 90 %.

## Retocar la sensación

Los números están al principio de `logic.ts`: `WOBBLE` (rigidez, ablandamiento por piso, freno y peso de lo
torcido), `TRAY` (cuánto persigue la bandeja al dedo), `LEVELS` y `SOCK_LEAD` (el hueco tras el calcetín). El test "se puede ganar siempre" avisa si un
cambio deja alguna combinación imposible para el piloto automático.

## Archivos y assets

- `logic.ts`: reglas, cimbreo (a pasos fijos de 5 ms) y el piloto automático del bot. Tests en `logic.test.ts`.
- `view.ts`: dibujo. `index.ts`: contrato y bot.
- `assets/`: profiterol, bandeja con la mano y calcetín, generados con `tools/comic.mjs --objeto=<nombre>`. Las
  caras, la nata del que se cae y las marcas se dibujan por código. Pendientes: sonidos (`plop`, `chof`, `derrumbe`).
