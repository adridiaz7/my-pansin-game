# «Pollo a la fuga», el juego del bohemio

Juego de jefe (GDD §6.3): uno largo, de 45 s y tres fases. Los muslos saltan de una sartén y se cazan con un
cubo de 7 trozos, que se va llenando.

## Controles

Solo puntero (dedo o ratón; con el ratón no hace falta pulsar).

- **Cubo:** sigue al dedo de lado a lado.
- **Pelos:** con pelos el cubo se queda quieto y el mismo dedo los barre, pasando por encima 3 o 4 veces.
- **Final:** tocar al pollo para plantarle el cubo encima.

## Reglas

| Fase | Qué pasa |
|---|---|
| 1. Aprender (3 trozos) | Un muslo cada vez, en arco, con una sombra donde va a caer (verde si el cubo está debajo). 2 muslos son un trozo. Uno en el suelo solo hace perder tiempo: la sartén tarda más en soltar otro. |
| 2. Se complica (4 trozos) | Saltan sin esperar al anterior y hacen falta 3 por trozo. Cada poco el bohemio avisa («¡JA…!») y se ríe: tiembla todo, los muslos cambian de rumbo y el cubo se llena de pelos. Con pelos el pollo rebota; si en 3,8 s siguen ahí, se pierde un trozo (y otro cada 3,8 s). |
| 3. Final | El reloj se para. Un pollo entero salta del cubo y corre hacia la salida. Se zafa dos veces y cae a la tercera. Si llega al borde, se lleva un trozo y acaba. |

Si se acaba el tiempo, termina sin completar y paga en proporción. El cubo lleno paga 80.

## Números

Están juntos en `FRIED`, al principio de `logic.ts`. La velocidad del día acorta vuelos y esperas y hace
correr más al pollo.

Con los actuales, un jugador simulado que no falla llega al final con unos 15 s de sobra (entre 12 y 17).
Con un trozo perdido por los pelos le sobran unos 7 s; con dos llega muy justo, y con tres se queda sin
final. Los tests «el ritmo» vigilan las dos puntas.

## Archivos

- `logic.ts`: las reglas, sin Phaser. De la pantalla solo conoce la posición horizontal.
- `layout.ts`: dónde va cada cosa, la forma del vuelo y cuánto barre un trazo.
- `view.ts` y `art.ts`: el dibujo, todo por código.
- `index.ts`: une todo con la entrada, los sonidos y el bot.
