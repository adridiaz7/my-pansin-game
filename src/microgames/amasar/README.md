# ¡Amasa! (`amasar`)

Hay que golpear la masa las veces necesarias antes de que se acabe el tiempo. Cada golpe la acerca a la
silueta a trazos. La masa tiene cara: se queja a cada golpe, sonríe al terminar y saca la lengua si se gana ella.

**Para jugarlo:** `npm run dev` y abre `?microgame=amasar&difficulty=1&product=tarta&variant=1`.

## Controles

| Acción | Efecto |
|---|---|
| Espacio o botón táctil | Un golpe. |
| Clic o toque en la zona de juego | Un golpe. |
| Mantener pulsado | Cuenta como un solo golpe. |

## Productos

El producto cambia **solo el aspecto**.

| `product` | Masa |
|---|---|
| `barra` | Pegote que se estira hasta ser una barra. |
| `tarta` | Masa enorme y amarilla, con manos pequeñas en comparación. |

## Variantes

| `variant` | Masa | Diferencia |
|---|---|---|
| 0 | Dócil (cejas de pena) | Lo amasado se conserva. |
| 1 | Rebelde (ceño fruncido) | Si se para, tiembla, se burla y se encoge. |

## Dificultades

| Dificultad | Duración | Golpes | Ritmo mínimo (*) | Rebelde: espera / pérdida |
|---|---|---|---|---|
| 1 | 4 s | 12 | 3,1 por s | 500 ms / 2 golpes por s |
| 2 | 3,4 s | 14 | 4,35 por s | 400 ms / 3 golpes por s |
| 3 | 2,8 s | 13 | 5,05 por s | 350 ms / 4 golpes por s |

(*) Ritmo constante y 0,4 s de reacción. Sin reacción: 2,8, 3,85 y 4,3. La rebelde pide lo mismo si no se para.

La meta es `ritmo × duración` (3, 4 y 4,7 por segundo) y nunca pasa de 5 por segundo: al subir `speed` hay menos
tiempo y menos golpes. **Puntos:** de 50 a 100 según el tiempo que sobre.

## Assets

En `assets/`, generados con `tools/comic.mjs` desde `ref/objetos` (imágenes de IA del autor):

| Archivo | Qué es | Cómo regenerarlo |
|---|---|---|
| `masa.webp` | La masa. La tarta usa la misma, teñida de amarillo. | `node tools/comic.mjs --objeto=masa src/microgames/amasar/assets` |
| `mano_puno.webp` | Un puño; el otro es el mismo en espejo. | `node tools/comic.mjs --objeto=mano_puno src/microgames/amasar/assets` |

Por código: la cara, el contorno de tinta de la masa (se repasa para que no adelgace al estirarla) y la
silueta a trazos (ambos calcados del borde de `masa.webp`), las mangas que llegan hasta arriba, la harina y
las estrellas. `destroy()` retira también las dos texturas. Sin sonidos todavía.

La imagen original de la masa es pequeña: el archivo sale ampliado ×1,73.
