# «Partida de rol», el juego del gigante verde

Juego de jefe (GDD §6.3): uno largo, de 45 s y tres fases. Se lanza un dado de veinte y **el número decide la
prueba**. Cada prueba superada da un trozo: seis cuadernillos del manual y, el último, el dado.

Tiene además, a prueba y aún fuera del GDD, un **intermedio** antes del final y un **bis** si se gana con
tiempo de sobra.

## Controles

Solo puntero (dedo o ratón).

- **Lanzar:** coger el dado y soltarlo, con impulso hacia donde sea. Un toque también vale.
- **¡ATACA!:** tocar 5 veces al bicho, que no para quieto.
- **¡ABRE!:** arrastrar los dos cerrojos hasta el final, uno detrás de otro.
- **¡HECHIZO!:** tocar las runas 1, 2, 3 y 4, o unirlas arrastrando. Tocar una que no toca vuelve a empezar;
  pasar por encima arrastrando, no.
- **¡SUJETA!** (pifia): 6 toques donde sea.
- **Paloma:** cogerla y soltarla hacia la izquierda (basta con 40 px). Soltada de otra forma, sigue volando.
- **Final:** tocar el dado cuando va a pararse.
- **Intermedio:** un toque lo salta, pasados 0,6 s y si no se venía machacando.
- **Bis:** tocar los dados que caen con un 20.

## Reglas

| Dado | Prueba | Fase 1 | Fase 2 |
|---|---|---|---|
| 2 a 7 | ¡ATACA! | 3,6 s | 2,6 s |
| 8 a 13 | ¡ABRE! | 3,5 s | 2,5 s |
| 14 a 19 | ¡HECHIZO! | 4 s | 2,9 s |
| 20 | Crítico: el trozo llega solo, con fiesta | no sale | |
| 1 | Pifia: machacando se salva el trozo | no sale | 2,6 s |

Una prueba sin superar quita un trozo (si hay) y se vuelve a lanzar. Una pifia superada da el trozo, como
cualquier otra. No sale la misma prueba tres veces seguidas.

| Fase | Qué pasa |
|---|---|
| 1. Aprender (3 trozos) | Las tres pruebas, una vez cada una. |
| 2. Palomas (4 trozos) | Menos tiempo, salen el 20 y la pifia, y el gigante lanza palomas sin cabeza hacia el manual: avisa 0,8 s y vuelan 2,4 s. Si llega, arranca un trozo. Nunca más de una, y alarga 0,8 s la prueba en la que sale. Cogida, se queda quieta. |
| 3. Final | El reloj se para. El dado va a pararse en el 1; cada toque de la compañera lo empuja (7, 12, 16 y 20). Cada vez hay 1,3 s. Si se para antes, pifia: pierde un trozo (el dado) y acaba. |

Si se acaba el tiempo, termina sin completar y paga en proporción. Todo entero paga 80.

## Intermedio y bis

- **Intermedio (6 s).** Al ganar el séptimo trozo se paran el reloj y el juego: él, solemne como un director de
  juego, anuncia la última tirada, y ella está harta (lista `es.boss.gigante.intermission.lines`, ahí van las
  personalizadas). Debajo, qué toca hacer en el final.
- **Bis («¡Botín!»).** Si se llega al 20 y quedan 5 s o más, se juega el tiempo que sobraba: llueven dados de
  veinte y cada 20 tocado (de oro, con destellos) vale 2 monedas, hasta 40. Los demás son de piedra y solo dicen
  «¡bah!»: no restan. Con menos de 5 s o con el final fallado, todo acaba sin bis. `bossEnded` sale una sola
  vez, al final del bis.

Para quitar cualquiera de los dos, su `enabled` a `false` en `SHOW` (`../shared/show.ts`), que es donde están
también sus tiempos y el máximo. Los de la lluvia, en `HOARD` (`encore.ts`).

Extra medio de un jugador simulado (80 partidas), según lo que tarda en cazar cada 20:

| Pruebas falladas | cada 0,6 s | cada 0,8 s |
|---|---|---|
| 0 | 40 | 40 |
| 1 | 29 | 23 |
| 2 | 0 (no llega al bis) | 0 |

## Números

Están juntos en `ROLE`, al principio de `logic.ts`. La velocidad del día divide los tiempos del juego.

Con los actuales, el jugador simulado del test (0,6 s en lanzar, 0,7 s en reaccionar) que no falla llega al
final con unos 18 s de sobra (mínimo 17); una persona, algo menos. Con un fallo le sobran unos 9 s, con dos se
queda sin final tres de cada diez veces y con tres, siempre. Cada fallo cuesta unos 9 s: la prueba perdida y la
que repone el trozo. El test «el ritmo» vigila estas proporciones.

## Archivos

- `logic.ts`: las reglas, sin Phaser ni píxeles.
- `layout.ts`: dónde va cada cosa y por dónde vuelan el bicho y la paloma.
- `encore.ts`: la lluvia de dados del bis. `fight.ts`: une la partida, el intermedio y el bis. Sin Phaser.
- `../shared/`: lo común a cualquier jefe: tiempos, guarda y monedas (`show.ts`) y su dibujo (`ShowView.ts`).
- `view.ts` y `art.ts`: el dibujo. Los dados son imágenes (`tools/objetos/jefe_gigante_dado*`); el resto, por código.
- `index.ts`: une todo con la entrada, los sonidos y el bot.
