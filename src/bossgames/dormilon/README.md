# «Adivina el sueño», el juego del dormilón

Juego de jefe (GDD §6.3): uno largo, de 45 s y tres fases. No dice claro lo que pide: **lo sueña**. En una
nube sobre la mesa hay una silueta a manchones que se va aclarando, y debajo unas cartas. Los 7 trozos son
7 sueños que se van guardando en un tarro.

## Controles

Solo puntero (dedo o ratón): tocar una carta, o tocar un despertador.

## Reglas

| Fase | Qué pasa |
|---|---|
| 1. Aprender (3 sueños) | Un objeto y 3 cartas que no se parecen entre sí. |
| 2. Sueño revuelto (4 sueños) | El objeto lleva algo pegado (patas, alas, ruedas o cuernos) y hay que tocar las dos cartas, entre 4 (hasta 5 sueños guardados, 5 después) con parecidos. |
| 3. Despertadores | El reloj se para. Hay que apagar 5 antes de que se llene el ruido (unos 6 s) y abra el ojo. Uno, el de las zapatillas, se escapa 1 o 2 veces. Si se llena, se despierta: un trozo menos y se acaba. |

- La silueta se ve clara a los 4 s y aguanta 1,5 s más; después el sueño se escapa, sin dar ni quitar.
- **Acertar antes paga más:** cada sueño vale entero hasta 1,8 s y baja hasta la mitad. La moneda de la
  izquierda se va apagando. Los 7 rápidos son 80 monedas.
- Tocar una carta que no es: se revuelve, se esfuma un sueño del tarro y viene otro con cartas nuevas.
- Si se acaba el tiempo, paga lo que valga lo que haya en el tarro.
- Ni lo soñado ni las mismas cartas salen dos veces seguidas.

## Números

Están juntos en `SLEEPER`, al principio de `logic.ts`. La velocidad del día divide los tiempos del sueño y
del final.

Con los actuales, un jugador que acierta a los 2,8 s (en la fase 2, a los 3 y 3,9 s) y no falla llega al
final con unos 15 s de sobra; aguanta dos fallos y con tres se queda sin final. El test «el ritmo» vigila
estas proporciones.

## Archivos

- `logic.ts`: las reglas, sin Phaser ni píxeles.
- `shapes.ts`: las siluetas como datos (12 objetos y 4 añadidos). Con ellas se pintan las cartas y la nube.
- `layout.ts`: dónde va cada cosa y qué toca el dedo.
- `view.ts` y `art.ts`: el dibujo, todo por código.
- `index.ts`: une todo con la entrada, los sonidos y el bot.

Para añadir un objeto: su nombre en `BODIES` y `KIN` (`logic.ts`), su silueta en `BODY_ART` (`shapes.ts`)
y su rótulo en `es.boss.dormilon.things`. Los tests avisan si se parece demasiado a otro o si un añadido
le queda flotando.
