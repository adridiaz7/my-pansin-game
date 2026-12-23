# ¡Dorado! (plantilla)

Un pan se tuesta y hay que tocarlo cuando está dorado: antes está crudo y después se quema.
Es la **referencia que se copia** para crear un microjuego. No sale en la tienda.

**Para jugarlo:** `npm run dev` y abre `?microgame=_plantilla&difficulty=1`. También admite `product`,
`variant`, `speed`, `seed` y `rush=1`.

## Controles

| Acción | Efecto |
|---|---|
| Tocar el pan | Lo saca. Dorado, acierto; crudo o quemado, fallo. |
| Tocar fuera del pan | Nada. |
| No tocar | Se quema y se falla al agotarse el tiempo. |

No usa el botón de acción.

## Productos

El producto cambia **el aspecto**; las reglas son las mismas.

| `product` | Pan |
|---|---|
| `pan_rebanadas` | De molde |
| `barra` | Baguette, más ancha y con cortes |

## Variantes

La variante cambia **el comportamiento** y se combina con cualquier producto.

| `variant` | Diferencia |
|---|---|
| 0 | Se tuesta a ritmo constante. |
| 1 | Parece que no hace nada y se dora de golpe. |

## Dificultades

El momento en que empieza a dorarse se sortea entre el 40 y el 65 % del tiempo.

| Dificultad | Duración | Tiempo dorado |
|---|---|---|
| 1 | 5 s | 1,1 s |
| 2 | 4,25 s | 0,72 s |
| 3 | 3,5 s | 0,46 s |

**Puntos:** 100 en el centro del dorado y 50 en los bordes.

## Sonidos

`saltar`, al sacar el pan. Se declaran en `sounds` y se piden con `ctx.playSound`; hasta que haya audio no se
oyen, pero el contrato falla si se pide uno sin declarar.

## Assets

Ninguno: todo se dibuja por código con la paleta.

## Qué hace cada archivo

| Archivo | Qué contiene | Por qué está aparte |
|---|---|---|
| `logic.ts` | Las reglas, con todos los números. | Se prueba en milisegundos, sin abrir el navegador. |
| `logic.test.ts` | Los tests de las reglas, escritos antes. | — |
| `view.ts` | El dibujo. Lee la lógica y no decide nada. | Se puede cambiar el arte sin romper las reglas. |
| `index.ts` | Une las dos y cumple el contrato. | Es lo único que conoce el resto del juego. |

## Crear uno nuevo

1. Copia esta carpeta y ponle el `id` del microjuego.
2. Escribe los tests de `logic.test.ts` y después `logic.ts`.
3. Cambia `view.ts` e `index.ts`. El `id` tiene que ser igual que el nombre de la carpeta. Según lo que sea:
   - **Paso de una receta** (`kind: 'step'`): `products` son los productos que llevan ese paso en
     `src/core/recipes.ts`; el contrato comprueba que coinciden.
   - **Imprevisto** (`kind: 'incident'`): no lleva `products` ni recibe `ctx.product`, porque sale en cualquier
     pedido. Su `id` tiene que estar en `src/core/incidents.ts`.
4. Añade el nombre y la instrucción en `src/i18n/es.ts` y una línea en `microgames`, en `registry.ts`.
5. Pasa `npm test` y `npx playwright test microgames`. El test de contrato lo encuentra solo.
6. Reescribe este `README.md`.

**Errores fáciles de cometer:**

- **Usar el reloj de Phaser para las reglas.** Las reglas avanzan solo con `update(dtMs)`; los tweens, solo para adornar.
- **Sacudir la cámara.** Mueve también la barra de tiempo, que no es tuya, y el contrato lo da por dibujo fuera de la
  zona. Sacude tus objetos.
- **Medir en píxeles de pantalla.** Todo se coloca a partir de `ctx.area`, que cambia en hora punta y con el botón.
