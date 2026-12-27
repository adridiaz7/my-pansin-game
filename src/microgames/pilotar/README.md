# Pansin cohete (`pilotar`)

Imprevisto (GDD §6.7), desde el día 7: Pansin sale propulsado por su propia diarrea y hay que meterlo por la
puerta del baño, que tiene patas y ojos y no se deja. Al acertar, portazo y Pansin en el váter; al fallar,
se desploma en su charco y la puerta se ríe.

**Para jugarlo:** `npm run dev` y abre `?microgame=pilotar&difficulty=1&variant=1`. También admite `rush=1`,
`speed` y `seed`.

## Controles

| Acción | Efecto |
|---|---|
| Mantener pulsado | Pansin acelera hacia el dedo o el ratón. |
| Arrastrar | Cambia hacia dónde va. |
| Soltar | Planea y frena (unos 170 px desde la velocidad máxima). |

Solo cuenta el primer dedo. No usa el botón de acción.

- **Acierto:** el centro de Pansin entra en el hueco con la puerta abierta. No importa a qué velocidad.
- **Fallo:** se acaba el tiempo. Sin tocar nada se pierde siempre.
- **Chocar** con paredes, suelo o techo deja una mancha y no resta nada.
- **Puntos:** de 50 a 100 según el tiempo que sobre.

## La puerta

- **Regate:** la primera vez que Pansin se le echa encima (a menos de 250 px y acercándose a más de 150 px/s),
  se cierra de un portazo, le salta por encima, cae en la otra punta y jadea. Cerrada no se puede entrar.
- **Huida:** después corre lejos de él cuando está cerca. A los 1,1 s seguidos, o si llega a la pared, jadea.
- **Por qué el regate:** la puerta es más lenta que Pansin. Sin él, bastaba con dejar el dedo quieto más allá
  de ella para atravesarla. Un test recorre toda la zona y comprueba que ningún punto quieto gana.

## Variantes

| `variant` | Qué pasa |
|---|---|
| 0 | Corredora: regate y, después, carreras y jadeos. |
| 1 | Saltarina: además, la primera vez que la arrinconan se agacha 0,4 s y salta otra vez a la otra punta. |

## Dificultades

| Dificultad | Duración (hora punta) | Hueco (ancho x alto) | Puerta, px/s | Huye si está a | Jadeo |
|---|---|---|---|---|---|
| 1 | 7 s (5,8) | 150 x 180 | 150 | 220 px | 0,8 s |
| 2 | 7 s (5,8) | 130 x 170 | 210 | 260 px | 0,6 s |
| 3 | 6,3 s (5,3) | 110 x 160 | 270 | 300 px | 0,4 s |

Pansin llega a 500 px/s (aceleración 1500, freno 3 por segundo). La física avanza en pasos fijos de 1/120 s:
da el mismo resultado a cualquier ritmo de fotogramas. Los números están juntos al principio de `logic.ts`.

## Sonidos

`chorro` (al pulsar), `aire` (cada 0,45 s mientras se mantiene), `plaf` (golpe), `cerrar` y `saltar` (la
puerta), `portazo` (acierto) y `chof` (fallo).

**Faltan:** una pedorreta propulsora continua, las patitas de la puerta y un grito de Pansin.

## Assets

Imágenes propias en `assets/`, que salen de las fichas `tools/objetos/pilotar_*.mjs` con
`node tools/comic.mjs --objeto=<nombre> src/microgames/pilotar/assets`.

La puerta en sus cuatro gestos (partida en dintel, hueco y patas para encajar en el hueco de la lógica), la mancha y
Pansin volando. El Pansin parado y el del váter son copias de dibujos del propio juego. La sala es la de `wall.ts`; el chorro va por código.

## Archivos

| Archivo | Qué contiene |
|---|---|
| `logic.ts` | Las reglas y la física, con todos los números. |
| `logic.test.ts` | Los tests de las reglas, escritos antes. |
| `view.ts` | El dibujo. Lee la lógica y no decide nada. |
| `index.ts` | Une las dos y cumple el contrato. |
