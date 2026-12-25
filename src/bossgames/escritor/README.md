# «Tacha la frase», el juego del escritor

Juego de jefe (GDD §6.3): uno largo, de 45 s y tres fases. El escritor escribe en una página y **lo que
escribe se cumple en cuanto pone el punto**. En la mesa está su pedido, una bellota de 7 trozos.

## Controles

Solo puntero (dedo o ratón).

- **Tachar:** pasar por encima de la palabra, de lado a lado, en cualquier sentido. Basta con cruzar el 60 %.
  Se perdona rozar la de al lado; cruzar tres a la vez cuenta como fallo.
- **Ladrón:** tocarlo o pasarle el dedo por encima mientras corre.
- **Final:** arrastrar el papel «…al» detrás de «Fin».

## Reglas

| Fase | Qué pasa |
|---|---|
| 1. Aprender (3 trozos) | Solo amenazas, con la palabra en rojo y la sombra de lo que va a caer. Tachada antes del punto: un trozo. Si no, cae sobre la bellota y quita uno. |
| 2. Se complica (4 trozos) | Escribe más rápido y en una sola tinta. Mezcla amenazas, inofensivas (no se tocan: ni quitan ni dan) y ladrones (si salen, roban un trozo salvo que se les atrape; atraparlos en la carrera no da trozo). |
| 3. Final | El reloj se para. «Fin» muy despacio y unos 6 s para añadir «…al». Si no, cierra el libro, quita un trozo y acaba. |

Tachar la palabra que no era aturde 600 ms y la frase ya no se puede salvar (se acaba de escribir el doble
de deprisa). Si se acaba el tiempo, termina sin completar y paga en proporción. La bellota entera paga 80.

## Números

Están juntos en `WRITER`, al principio de `logic.ts`. La velocidad del día divide los tiempos de escritura.

Con los actuales, un jugador que tarda 1,3 s en tachar (1,5 en la fase 2) y no falla llega al final con unos
19 s de sobra (mínimo 16; una persona de verdad, algo menos); aguanta dos fallos, con tres casi siempre se
queda sin final. Cada fallo cuesta unos 7 s: la frase perdida más la que repone el trozo. El test «el ritmo»
vigila estas proporciones.

Ojo al alargar la pelea: la prueba de navegador da 30 s reales por pelea y el bot del día avanza un
fotograma simulado por fotograma real. El del escritor tarda ya entre 23 y 27 s.

## Frases

En `es.boss.escritor` (`src/i18n/es.ts`), en tres listas: `threats`, `thieves` y `harmless`. En las dos
primeras, `word` es la palabra que se tacha, sin signos y escrita igual que en la frase. Cada frase acaba en
punto, tiene 5 palabras y 26 letras como mucho (27 caracteres con los espacios) y no se repite ninguna hasta
gastar su lista. Los tests comprueban todo esto. No hace falta tocar nada más: la que cae sale como un
borrón de tinta con la palabra escrita, salvo «piano» y «yunque», que tienen dibujo propio (`art.ts`).

## Archivos

- `logic.ts`: las reglas, sin Phaser ni píxeles.
- `layout.ts`: dónde va cada cosa y qué palabras cruza un trazo.
- `view.ts` y `art.ts`: el dibujo, todo por código.
- `index.ts`: une todo con la entrada, los sonidos y el bot.
