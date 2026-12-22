# ¡Sácalo! (`hornear`)

Un horno de piedra con varias bocas y en cada una una pieza con cara que se tuesta a su ritmo. Hay que tocar
cada una cuando está dorada: duerme mientras está cruda, abre los ojos y echa chispas en su punto, y se
carboniza si se pasa.

**Para jugarlo:** `npm run dev` y abre `?microgame=hornear&difficulty=1&product=tarta&variant=1`.

## Controles

| Acción | Efecto |
|---|---|
| Clic o toque en una boca con la pieza dorada | La saca. |
| Clic o toque en una pieza cruda | La pieza protesta y cuenta un error. Otro toque en ella durante 300 ms no cuenta. |
| Tocar entre bocas o una boca vacía | Nada. |

No usa el botón de acción. Valen dos dedos.

- **Acierto:** sacar todas las piezas doradas.
- **Fallo:** que se queme una (se pierde en ese instante) o sacar en crudo más veces de las permitidas.
- **Puntos:** media de las piezas (100 en el centro del dorado, 50 en los bordes), menos 20 por error.

## Productos

El producto cambia **solo el aspecto**.

| `product` | Pieza |
|---|---|
| `barra` | Barra con cortes. |
| `magdalena` | Magdalena en su papel. |
| `tarta` | Piso de bizcocho en su molde. |

## Variantes

| `variant` | Diferencia |
|---|---|
| 0 | Tueste constante. |
| 1 | Humo: una nube tapa cada boca un momento. Se va, como tarde, antes de la mitad de su dorado. |
| 2 | Llamarada: una boca avisa (300 ms) y su pieza se dora antes de lo que parecía (12 % de la duración). En partidas de menos de 3,15 s (speed alto), el aviso y la aceleración se acortan en proporción. |

## Dificultades

| Dificultad | Duración | Piezas | Tiempo dorado | Separación entre doradas | Errores perdonados | Humo | Llamaradas |
|---|---|---|---|---|---|---|---|
| 1 | 4,5 s | 2 | 1,08 s | 20-30 % | 1 | 0,6 s | 1 |
| 2 | 3,8 s | 3 | 0,77 s | 14-19 % | 1 | 0,7 s | 1 |
| 3 | 3,15 s | 3 | 0,54 s | 14-19 % | 0 | 0,8 s | 2 |

La primera se dora entre el 28 y el 36 % del tiempo y el orden de las bocas se sortea. El dorado nunca baja de
0,35 s. Los números están juntos al principio de `logic.ts` (`LEVELS`).

## Assets

Ninguno: todo se dibuja por código con la paleta. Sin sonidos todavía.
