# «Pollo a la fuga», el juego del bohemio

Juego de jefe (GDD §6.3): uno largo, de 45 s y tres fases. Los muslos saltan de una sartén y se cazan con un
cubo de 7 trozos, que se va llenando.

Tiene además, a prueba y aún fuera del GDD, un **intermedio** antes del final y un **bis** si se gana con
tiempo de sobra.

## Controles

Solo puntero (dedo o ratón; con el ratón no hace falta pulsar).

- **Cubo:** sigue al dedo de lado a lado.
- **Pelos:** con pelos el cubo se queda quieto y el mismo dedo los barre, pasando por encima 3 o 4 veces.
- **Final:** tocar al pollo para plantarle el cubo encima.
- **Intermedio:** un toque lo salta, pasados 0,6 s y si no se venía machacando.
- **Bis:** tocar los pollos que cruzan.

## Reglas

| Fase | Qué pasa |
|---|---|
| 1. Aprender (3 trozos) | Un muslo cada vez, en arco, con una sombra donde va a caer (verde si el cubo está debajo). 2 muslos son un trozo. Uno en el suelo solo hace perder tiempo: la sartén tarda más en soltar otro. |
| 2. Se complica (4 trozos) | Saltan sin esperar al anterior y hacen falta 3 por trozo. Cada poco el bohemio avisa («¡JA…!») y se ríe: tiembla todo, los muslos cambian de rumbo y el cubo se llena de pelos. Con pelos el pollo rebota; si en 3,8 s siguen ahí, se pierde un trozo (y otro cada 3,8 s). |
| 3. Final | El reloj se para. Un pollo entero salta del cubo y corre hacia la salida. Se zafa dos veces y cae a la tercera. Si llega al borde, se lleva un trozo y acaba. |

Si se acaba el tiempo, termina sin completar y paga en proporción. El cubo lleno paga 80.

## Intermedio y bis

- **Intermedio (6 s).** Al completar el séptimo trozo se paran el reloj y el juego: sale él en grande, con
  una carcajada que sacude la pantalla, una de sus frases (lista `es.boss.bohemio.intermission.lines`, ahí
  van las personalizadas) y qué toca hacer en el final.
- **Bis («¡Otra!»).** Si el pollo cae y quedan 5 s o más, se juega el tiempo que sobraba: una bandada de
  pollos cruza la mesa y cada uno que se toca vale 2 monedas, hasta 40. No se puede perder nada. Con menos
  de 5 s o con el final fallado, todo acaba sin bis. `bossEnded` sale una sola vez, al final del bis.

Para quitar cualquiera de los dos, su `enabled` a `false` en `SHOW` (`../shared/show.ts`), que es donde están
también sus tiempos y el máximo. Los de la bandada, en `FLOCK` (`encore.ts`).

Extra medio de un jugador simulado (20 partidas), según lo que tarda en cazar cada pollo del bis:

| Trozos perdidos por los pelos | cada 0,6 s | cada 0,8 s |
|---|---|---|
| 0 | 40 | 37 |
| 1 | 22 | 16 |
| 2 | 0 (no llega al bis) | 0 |

## Números

Están juntos en `FRIED`, al principio de `logic.ts`. La velocidad del día acorta vuelos y esperas y hace
correr más al pollo.

Con los actuales, un jugador simulado que no falla llega al final con unos 15 s de sobra (entre 12 y 17).
Con un trozo perdido por los pelos le sobran unos 7 s; con dos llega muy justo, y con tres se queda sin
final. Los tests «el ritmo» vigilan las dos puntas.

## Archivos

- `logic.ts`: las reglas, sin Phaser. De la pantalla solo conoce la posición horizontal.
- `encore.ts`: la bandada del bis. `fight.ts`: une la pelea, el intermedio y el bis. Sin Phaser.
- `../shared/`: lo común a cualquier jefe: tiempos, guarda y monedas (`show.ts`, sin Phaser) y su dibujo
  (`ShowView.ts`).
- `layout.ts`: dónde va cada cosa, la forma del vuelo y cuánto barre un trazo.
- `view.ts` y `art.ts`: el dibujo. El muslo, el pollo, el cubo y el hornillo son imágenes
  (`assets/sprites/jefe_bohemio_*`, con su ficha en `tools/objetos/`); el nivel del cubo, los pelos, el aceite y
  los efectos, por código. El pollo tiene una sola pose: se anima balanceándolo y achuchándolo.
- `index.ts`: une todo con la entrada, los sonidos y el bot.
