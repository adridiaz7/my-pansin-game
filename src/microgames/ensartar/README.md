# ¡Ensarta!

Unas rosquillas con alas vuelan de derecha a izquierda y hay que meterles un palo de brocheta por el agujero.
Entre ellas va un **flotador de pato** que no hay que pinchar. Es el paso único de la **brocheta de rosquillas**.

**Para jugarlo:** `npm run dev` y abre `?microgame=ensartar&difficulty=1`. También admite `variant`, `speed`,
`seed` y `rush=1`.

## Controles

El palo sigue **la altura** del puntero: con el ratón no hace falta pulsar y con el dedo da igual dónde se
apoye (abajo o junto a la mano no tapa nada). La posición horizontal no cuenta. El palo no salta: corre a
900 px/s como mucho. No usa el botón de acción.

## Reglas

Al cruzar la punta del palo:

| El palo está… | Rosquilla | Pato |
|---|---|---|
| En el agujero | Se ensarta | Se pincha: se pierde en el acto |
| Rozando la masa | Rebota y se pierde | Se pincha (el cuerpo y la cabeza) |
| Lejos | Pasa de largo y se pierde | Esquivado, no cuesta nada |

- **Se gana** al ensartar la tercera.
- **Se pierde** al pinchar el pato, cuando ya no quedan rosquillas para llegar a tres o por tiempo.
- El pato es siempre el segundo o el tercero en salir y vuela a la altura de la rosquilla anterior (hay que
  irse) o de la siguiente (hay que esperar para entrar).
- **Puntos:** de 40 a 100, según lo centrado y las rosquillas perdidas.
- **Sin tocar nada** no se gana: las rosquillas cruzan alternando por encima y por debajo del centro.

## Variantes

| `variant` | Diferencia |
|---|---|
| 0 | Vuelan rectas. |
| 1 | Las rosquillas ondulan; cruzan la punta a la altura de su rumbo. El pato va recto. |

## Dificultades

| Dificultad | Duración | Rosquillas | Fallos permitidos | Vuelo hasta la punta | Margen | Onda |
|---|---|---|---|---|---|---|
| 1 | 6 s | 4 | 1 | 1,6 s | ±34 px | 16 px |
| 2 | 6 s | 4 | 1 | 1,35 s | ±28 px | 22 px |
| 3 | 5,4 s | 3 | 0 | 1,2 s | ±24 px | 28 px |

En hora punta las alturas, los tamaños, los márgenes y la velocidad del palo se encogen con la zona.

## Cuánto se gana sin mirar

Medido en `logic.test.ts` con 400 partidas por estrategia: con vaivenes o saltos al azar, como mucho el 7 %;
sabiendo el ritmo (una arriba, otra abajo) pero sin mirar al pato, un 15 % en las dificultades 1 y 2 y nada
en la 3.

## A oscuras

`ensartar` está en `BLACKOUT.wide` (`src/config.ts`): la luz es la grande.

## Sonidos

`encajar` al ensartar, `chof` al rozar, `aire` cuando algo pasa de largo y `zureo` con `aire` al pinchar el pato.

## Assets

Imágenes propias en `assets/`, que salen de las fichas `tools/objetos/ensartar_*.mjs` con
`node tools/comic.mjs --objeto=<nombre> src/microgames/ensartar/assets`.

Las rosquillas, el pato (entero y pinchado) y la mano con el palo. Las alas y las flechas van por código, porque
aletean.
