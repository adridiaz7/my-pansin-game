# «Señales de humo», el juego del pirata

Juego de jefe (GDD §6.3): uno largo, de 45 s y tres fases, con intermedio y bis. Él echa el humo y el
jugador lo **moldea repasando una silueta de puntos**, para pedir chocolate a un barco lejano. Cada señal
acabada es una de las 7 partes del pedido: cuatro tramos de canuto y tres tabletas.

## Controles

Solo puntero (dedo o ratón).

- **Repasar:** arrastrar por encima de los puntos. Vale pasar a unos 34 px, empezar por cualquiera de los
  dos extremos y levantar el dedo: lo hecho no se borra. La diana amarilla va unos puntos por delante.
- **Borrones:** frotarlos.
- **Intermedio:** tocar para saltarlo. **Bis:** tocar los aros de humo.

## Reglas

| Fase | Qué pasa |
|---|---|
| 1. Aprender (3 trozos) | Tableta, taza y pan. Sin peligros. |
| 2. Se complica (4 trozos) | Pez, barco, botella, estrella, sombrero o calavera. Si se tarda con una, **el viento** avisa y deshace lo dibujado. **La tos** avisa y echa dos borrones que tapan puntos: si no se limpian a tiempo, cuesta un trozo. El trozo perdido se repone con una silueta corta de la fase 1. |
| Intermedio | Reloj parado: su tos y una de sus frases. |
| 3. Final | Reloj parado. El otro barco contesta con una peineta de humo y hay que devolvérsela, más grande, en 6 s. Si no, quita un trozo y acaba. |
| Bis | Solo si se completa con 5 s o más: aros de humo, 2 monedas cada uno, hasta 40. |

Si se acaba el tiempo, termina sin completar y paga en proporción. El pedido entero paga 80.

## Números

Están juntos en `SMOKE` (`logic.ts`) y `RINGS` (`encore.ts`). La velocidad del día divide los tiempos de la
tos, el viento y el final.

Con un jugador simulado que repasa a 230 px/s:

| Toses sin limpiar | Segundos de sobra | Monedas del bis |
|---|---|---|
| 0 | unos 17 | 40 |
| 1 | unos 12 | unas 38 |
| 2 | unos 7 | unas 25 |
| 3 | unos 2,5 | casi nada |

Es una simulación: hay que probarlo con una persona. Los tests «el ritmo» y «la pelea entera» vigilan las
proporciones.

## Siluetas y textos

Las siluetas están en `shapes.ts`, como trazos en píxeles alrededor de su centro (`DETAILS` son los adornos
que no se repasan). Las frases, en `es.boss.pirata`.

## Archivos

- `logic.ts`: las reglas, sin Phaser. `shapes.ts`: las siluetas.
- `encore.ts` y `fight.ts`: los aros del bis y la pelea entera, con el intermedio.
- `layout.ts`, `view.ts` y `art.ts`: el dibujo. El barco es una imagen (`tools/objetos/jefe_pirata_barco`); el resto, por código.
- `index.ts`: une todo con la entrada, los sonidos y el bot.
