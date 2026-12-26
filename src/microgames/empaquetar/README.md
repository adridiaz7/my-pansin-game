# Empaquetar ("¡EMPAQUETA!")

Un puzle rápido: hay que llenar una caja de pastelería, vista desde arriba, arrastrando piezas de bollería que
esperan a los lados. Las piezas **no se giran**. Es un paso de la caja de rosquillas.

**Para jugarlo:** `npm run dev` y abre `?microgame=empaquetar&difficulty=1&product=caja_rosquillas`. También
admite `variant`, `speed`, `seed` y `rush=1`.

## Controles

| Acción | Efecto |
|---|---|
| Arrastrar una pieza a la caja | Entra sola en el hueco libre más cercano donde quepa; el hueco se ilumina antes. |
| Soltarla lejos de un hueco | Vuelve a su sitio, sin castigo. |
| Volver a coger una colocada | Se puede mover, o sacar soltándola fuera de la caja. |
| Llenar la caja | Acierto al momento. |
| Agotar el tiempo | Único fallo. |

No usa el botón de acción. Solo cuenta el primer dedo; un puntero cancelado devuelve la pieza a donde estaba.

## Piezas

| Pieza | Casillas | Dibujo |
|---|---|---|
| Rosquilla | 1×1 | Glaseado de chocolate y virutas |
| Bollo | 2×2 | Amarillo, con cortes en cruz |
| Barrita rellena | 2×1 o 1×2 | Masa clara con crema de pistacho |
| Croissant | 3 en L, en cuatro posiciones | Tostado, con pliegues |

## Variantes

| `variant` | Diferencia |
|---|---|
| 0 | La caja está vacía. |
| 1 | Hay una rosquilla pegada con celo que no se mueve; el reparto se genera alrededor. |

## Dificultades

| Dificultad | Duración | Caja | Piezas |
|---|---|---|---|
| 1 | 6,5 s | 3×2 | 3 |
| 2 | 5,5 s | 4×2 | 4 |
| 3 | 4,55 s | 4×2 | 4 y una que sobra |

**Reparto:** se listan todas las formas de llenar los huecos con justo ese número de piezas, se descartan las de
piezas todas iguales, se sortea qué tipos salen y después cómo se colocan. Así siempre hay solución.

**Imán:** 70 px, con casillas de 100. **Puntos:** de 50 a 100 según el tiempo que sobra.

## Sonidos

`coger` al coger una pieza, `encajar` al entrar en un hueco y `cerrar` al llenar la caja.

## Assets

Imágenes propias en `assets/`, que salen de las fichas `tools/objetos/empaquetar_*.mjs` con
`node tools/comic.mjs --objeto=<nombre> src/microgames/empaquetar/assets`.

La caja (una sola imagen, partida en tapa y fondo), el lazo y las cuatro piezas. El papel de la caja cerrada va
por código.

## Archivos

| Archivo | Qué contiene |
|---|---|
| `logic.ts` | Las reglas, con todos los números, el reparto y las posiciones. |
| `logic.test.ts` | Los tests de las reglas, incluido un buscador por fuerza bruta. |
| `view.ts` | La caja, las piezas y los remates. |
| `index.ts` | Une las dos y cumple el contrato; el bot arrastra cada pieza. |
