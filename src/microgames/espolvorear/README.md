# ¡Espolvorea!

Una fila de rosquillas grandes sin azúcar y un azucarero. El azúcar **solo cae al agitarlo** y cubre la rosquilla
que hay debajo. Hay que cubrirlas todas sin enterrar ninguna. Es el paso de `caja_rosquillas`.

**Para jugarlo:** `npm run dev` y abre `?microgame=espolvorear&difficulty=1`. También admite `variant`, `speed`,
`seed` y `rush=1`.

## Controles

| Acción | Efecto |
|---|---|
| Mantener pulsado | El azucarero sigue al puntero. |
| Agitar (ida y vuelta, en cualquier dirección) | Cae azúcar. |
| Mover en línea recta o quedarse quieto | No cae (o casi nada). |
| Soltar | Deja el azucarero. |

No usa el botón de acción. Solo cuenta el primer dedo.

## Reglas

- Cada trazo cuenta a partir del primer **cambio de sentido**; retroceder menos de 12 px es temblor y no cuenta.
- Un trazo aprovecha como mucho 90 px, así que cruzar de una rosquilla a otra apenas echa nada.
- Se mide **recorrido**, no eventos: el mismo gesto da lo mismo con pocos o muchos movimientos.
- El azúcar cae a la rosquilla que queda bajo el puntero (dentro de su ancho). Agitando por debajo de ella, se pierde.
- **Lista** con 380 px de vaivén (100 %), algo menos de 1 s con un gesto cómodo. La barra de debajo lo enseña:
  blanco lo que lleva, verde lo que vale y rojo lo que la entierra.
- **Acierto** en cuanto todas están listas. **Fallo** al enterrar una o al agotarse el tiempo.
- **Puntos:** 100 sin pasarse; bajan hasta 50 cuanto más azúcar sobre.

## Variantes

| `variant` | Diferencia |
|---|---|
| 0 | Rosquillas quietas en una bandeja. |
| 1 | Van en una cinta que se desliza despacio de lado a lado. Hay que seguirlas. |

## Dificultades

| Dificultad | Duración | Rosquillas | Se entierra al |
|---|---|---|---|
| 1 | 5,5 s | 2 | 200 % |
| 2 | 4,68 s | 3 | 200 % |
| 3 | 3,85 s | 3 | 160 % |

## Sonidos

`agitar` (en cada cambio de sentido), `lista` (al quedar lista cada una) y `enterrada`.

## Assets

Imágenes propias en `assets/`, que salen de las fichas `tools/objetos/espolvorear_*.mjs` con
`node tools/comic.mjs --objeto=<nombre> src/microgames/espolvorear/assets`.

La rosquilla, el azucarero, la bandeja y la cinta. El azúcar va por código, grano a grano.

## Qué hace cada archivo

| Archivo | Qué contiene |
|---|---|
| `logic.ts` | Las reglas, con todos los números. |
| `logic.test.ts` | Los tests de las reglas, escritos antes. |
| `view.ts` | El dibujo. Lee la lógica y no decide nada. |
| `index.ts` | Une las dos, cumple el contrato y tiene el bot. |
