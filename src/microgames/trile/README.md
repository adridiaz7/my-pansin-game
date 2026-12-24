# Trile de váteres

Imprevisto (GDD §6.7, desde el día 7): Pansín asoma de un váter, cae la tapa y los tres cambian de sitio a
saltos. Al pararse, hay que tocar el suyo.

**Para jugarlo:** `npm run dev` y abre `?microgame=trile&difficulty=1`. También admite `variant`, `speed`,
`seed` y `rush=1`.

## Controles

Solo puntero (ratón o dedo). No usa el botón de acción.

| Acción | Efecto |
|---|---|
| Tocar el váter de Pansín, ya parados | Acierto: la tapa sale volando y aparece apretando. |
| Tocar otro, ya parados | Fallo: chorro marrón, y Pansín saluda desde el suyo. |
| Tocar antes de que paren | Nada: no castiga. |
| Tocar fuera de las tres columnas | Nada. |
| No tocar | Fallo al agotarse el tiempo: Pansín saluda desde el suyo. |

Cada váter se toca en una columna de 210 px de ancho, sin huecos entre ellas, para el dedo y para el temblor.

## Variantes

| `variant` | Qué pasa |
|---|---|
| 0 | Pídola: en cada cambio, uno salta por encima y el otro pasa por debajo (por delante del que se queda). |
| 1 | Amago: además, a veces el tercero salta y cae donde estaba. Solo en cambios entre vecinos. |

## Dificultades

| Dificultad | Duración | Mirar | Cambios | Cada uno | Elegir | Amagos (v1) | En hora punta (×1,2) |
|---|---|---|---|---|---|---|---|
| 1 | 6 s | 1,1 s | 3 | 0,76 s | 2,6 s | 1 | 3 cambios de 0,76 s |
| 2 | 6 s | 1,1 s | 4 | 0,72 s | 2,0 s | 1 | 4 cambios de 0,71 s |
| 3 | 5,4 s | 1,0 s | 5 | 0,58 s | 1,5 s | 2 | 4 cambios de 0,58 s |

Ningún cambio baja de 0,5 s (`MIN_SWAP_MS`): si no caben, se hacen menos, con un mínimo de 3. Para elegir
quedan siempre 1,2 s o más.

El sitio donde acaba Pansín se sortea **antes** que los cambios, así que los tres salen igual de veces: elegir
siempre el mismo, o el del principio, acierta 1 de cada 3. Además, se mueve al menos dos veces y nunca se
repite la misma pareja seguida.

**Puntos:** de 100 a 50 según lo que se tarde en elegir.

## Sonidos

`portazo` (cae la tapa), `plop` (cada caída), `encontrar` (acierto) y `chof` (chorro).

## Assets

`pansin.webp` y `pansin_saluda.webp` son recortes de `historia_pansin_bano` e `historia_pansin_drama`, dibujos
propios del juego. Los váteres, el chorro y el baño se dibujan por código.

Imágenes pendientes: váter cerrado, tapa suelta, Pansín apretando dentro del váter, Pansín saludando desde
dentro y salpicón marrón.

## Archivos

- `logic.ts`: cambios, posiciones, tiempos y acierto, sin Phaser. Tests en `logic.test.ts`.
- `view.ts`: dibuja según la lógica; el final va con animaciones de Phaser.
- `index.ts`: contrato y bot.
