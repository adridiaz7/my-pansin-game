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

En `assets/`, generados con `tools/comic.mjs` desde `ref/objetos` (imágenes de IA del autor). Cada uno se
regenera con `node tools/comic.mjs --objeto=<nombre> src/microgames/hornear/assets`.

| Archivo | Qué es |
|---|---|
| `horno_boca.webp` | Una boca. Se repite 2 o 3 veces, solapando los sillares. |
| `barra_cruda.webp` | La barra hasta que se dora. |
| `barra_dorada.webp` | La barra desde que se dora (sale de `barra_cocinada.jpeg`, al tamaño de la cruda). |
| `magdalena_cruda.webp` | La magdalena. |
| `tarta_cruda.webp` | El bizcocho en su molde. |

**Cómo se dora:** con color sobre la imagen. En la magdalena y la tarta solo cambia la masa: `view.ts` recorta
su contorno (`LOOKS`) y tiñe esa copia, así que el papel y el molde se quedan como están. Si se regenera una de
esas dos imágenes con otra forma, hay que volver a marcar su contorno y el sitio de la cara. Las medidas del
hueco de la boca (`OPENING`) salen también de la imagen.

Por código: la pared y la repisa que unen las bocas, las caras, las llamas y el resplandor, la sombra, los
destellos, las "z", el aviso de llamarada y el humo. `destroy()` retira también las texturas. Suena cada pieza que sale y cada toque en crudo.
