# «Ramen contra ventanas», el juego del informático

Juego de jefe (GDD §6.3): uno largo, de 45 s y tres fases. Se echan al cuenco, en orden, los siete
ingredientes del ramen mientras el informático llena la mesa de **ventanas emergentes**. Cada ingrediente es
un trozo de los 7.

Tiene además, a prueba y aún fuera del GDD, un **intermedio** antes del final y un **bis** si se gana con
tiempo de sobra.

## Controles

Solo puntero (dedo o ratón).

- **Echar:** arrastrar de la bandeja al cuenco el que enseña la nota en «AHORA».
- **Gesto**, después de echarlo, sobre el cuenco:

  | Ingrediente | Gesto |
  |---|---|
  | Caldo | Mantener pulsado 2 s (si se suelta, no se pierde lo vertido) |
  | Fideos | Remover: 5 pasadas de lado a lado |
  | Huevo, cebolleta, cerdo | Golpes: 4, 5 y 4 |
  | Alga, naruto | Ninguno |

- **Ventanas:** se cierran con la X (52 px). Tapan la bandeja o la nota, nunca el cuenco entero, y se quedan
  con el toque: lo de debajo no se puede tocar.
- **Final:** tocar «SÍ» o «NO».
- **Intermedio:** un toque lo salta, pasados 0,6 s y si no se venía machacando.
- **Bis:** tocar las ventanas, en cualquier parte.

## Reglas

| Fase | Qué pasa |
|---|---|
| 1. Aprender (3 trozos) | Ventanas de una en una; la siguiente sale 4 s después de cerrar la anterior. |
| 2. Se multiplican (4 trozos) | Sale una cada 4,2 s y cada una sin cerrar saca otra a los 3,8 s. La X de algunas huye a otra esquina una o dos veces. Con 4 abiertas avisa «¡MEMORIA LLENA!» y hay 2,2 s para cerrar alguna; si no, «¡ERROR!»: se cierran todas y se pierde un trozo. |
| 3. Final | El reloj se para. Tres preguntas en 7,5 s. La primera es siempre «¿Seguro que quieres ganar?». Los botones cambian de lado y casi siempre el malo es grande y verde y el bueno, gris. Una mal, o sin tiempo: «SISTEMA COLGADO», un trozo menos y acaba. |

Echar el que no toca lo estropea: se pierde el último trozo (que vuelve a tocar) y se aturde 0,9 s. El
orden de la receta cambia en cada partida y la bandeja (9 huecos, 7 ocupados) se recoloca con cada trozo. Si
se acaba el tiempo, paga en proporción. El ramen entero paga 80.

## Intermedio y bis

- **Intermedio (6 s).** Al completar el ramen se paran el reloj y el juego: sale él en grande, con
  «¡NIVEL FINAL!», una de sus frases (lista `es.boss.informatico.intermission.lines`, ahí van las
  personalizadas) y el aviso de leer bien los botones.
- **Bis («¡REPLAY!»).** Si acierta las tres preguntas y quedan 5 s o más, se juega el tiempo que sobraba: veinte
  ventanas salen en cascada y cada una reventada (tocándola donde sea) vale 1 moneda, hasta 40. A los 0,3 s
  sale otra en su hueco. No se puede perder nada. `bossEnded` sale una sola vez, al final del bis.

Para quitar cualquiera de los dos, su `enabled` a `false` en `SHOW` (`../shared/show.ts`). Los números de la
cascada, en `CASCADE` (`encore.ts`).

Extra medio de un jugador simulado (60 partidas), según lo que tarda en reventar cada ventana:

| Ingredientes equivocados | cada 0,35 s | cada 0,6 s |
|---|---|---|
| 0 | 40 | 26 |
| 1 | 28 | 16 |
| 2 | 1 (casi nunca quedan 5 s) | 1 |

## Números

Están juntos en `RAMEN`, al principio de `logic.ts`. La velocidad del día acorta las ventanas y el vertido.

Con los actuales, un jugador de reloj que no falla llega al final con unos 16 s de sobra (una persona, algo
menos). Cada fallo cuesta unos 6 s: con dos se llega casi siempre; con tres, no. El test «el ritmo» vigila
estas proporciones.

## Textos

En `es.boss.informatico` (`src/i18n/es.ts`): `popups` (título de 16 letras como mucho y cuerpo de 48),
`lastQuestion` y `questions` (32 como mucho, con `yes: true` si la buena es «SÍ»). Las preguntas tienen que
tener una sola respuesta: nada de dobles negaciones que se puedan leer de dos maneras.

## Archivos

- `logic.ts`: las reglas, sin Phaser ni píxeles.
- `layout.ts`: dónde va cada cosa y la cuenta de pasadas al remover.
- `encore.ts`: la cascada del bis. `fight.ts`: une la pelea, el intermedio y el bis. Sin Phaser.
- `encoreView.ts`: el dibujo del bis; el del intermedio es el común (`../shared/ShowView.ts`).
- `view.ts` y `art.ts`: el dibujo. Los ingredientes y el cuenco son imágenes
  (`assets/sprites/jefe_informatico_*`, con su ficha en `tools/objetos/`). Dentro del cuenco, el huevo (partido), el
  alga, el naruto y el cerdo usan su pieza; el caldo, los fideos y la cebolleta picada, el código. Las ventanas,
  los botones y los efectos, por código.
- `index.ts`: une todo con la entrada, los sonidos y el bot.
