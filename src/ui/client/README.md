# Clientes en la tienda

Un cliente son **tres sprites** (tranquilo, alterado y enfadado) más una **ficha de datos**. El gesto y el
enrojecimiento ya vienen dibujados en los sprites (GUIA-ARTE §4.2); el código solo cambia de sprite y añade lo
que se mueve, y ese código es el mismo para todos.

## Cómo fluye

```
paciencia (core) → estado → efectos → Phaser
core/patience.ts   calm     moodEffects.ts   ClientView.ts
                   upset    "qué se mueve    "textura del estado, posición,
                   angry     ahora"           sudor y humo"
```

La tienda (`core/shop.ts`) dice quién hay y con qué cara. `ui/shop/queueModel.ts` decide dónde está cada uno
(entra, avanza, se va) y `ui/shop/QueueView.ts` crea un `ClientView` por cliente.

| Archivo | Qué hace |
|---|---|
| `moodEffects.ts` | Para un estado y un instante: respiración (onda suave), temblor y sacudidas (a saltos), sudor y humo. |
| `effectShapes.ts` | La forma de la gota y de las bocanadas. |
| `ClientView.ts` | La única pieza con Phaser. |
| `clientArt.ts` | El tipo de la ficha y el tamaño del sprite. |
| `clients/` | Una ficha por cliente y el índice por tipo. |

Todo salvo `ClientView.ts` es lógica sin Phaser y tiene tests.

El sudor y el humo se pintan con `Graphics`, con relleno plano de la paleta y contorno de tinta. El cliente
nunca se mueve hacia arriba, así su base no asoma por encima del mostrador.

## Ver un personaje sin programar nada

Con `npm run dev`, abre `?client=monja`: todos los clientes son de ese tipo. Con un personaje que aún no es
cliente (`?client=alcalde`), ocupa el sitio de la abuela; el estado que no esté dibujado usa el tranquilo, y sin
ficha no salen el sudor ni el humo. Se combina con `?relleno=1` y `?microgame=_plantilla`.

## Añadir un cliente

1. Genera sus sprites con `node tools/comic.mjs <nombre>` (GUIA-ARTE §4.1).
2. Crea `clients/<nombre>.ts` con la ficha.
3. Añade el tipo al core (`core/clients.ts`) y su ficha a `clients/index.ts`.
4. Añade su nombre al patrón de sprites de `PreloadScene`.
5. Mira los tres estados en el navegador. Para el test de los sprites reales, toma de ejemplo
   `tests/unit/clientSprites.test.ts`.

```ts
import type { ClientArt } from '../clientArt';

export const pirata: ClientArt = {
  sprites: { calm: 'pirata_tranquilo', upset: 'pirata_alterado', angry: 'pirata_enfadado' },
  sweat: { x: 90, y: 30 },
  smoke: [
    { x: 40, y: 58, direction: -1 },
    { x: 90, y: 58, direction: 1 },
  ],
};
```

Los números del ejemplo son inventados: hay que medirlos en el sprite.

| Campo | Qué es | Si se omite |
|---|---|---|
| `sprites` | Clave de la imagen de cada estado. Obligatorio. | — |
| `sweat` | Punta superior de la gota. | Sin sudor. |
| `smoke` | Puntos de salida y hacia dónde va cada uno (`-1` izquierda, `1` derecha). Puede haber uno solo. | Sin humo. |

Las posiciones van en **píxeles de juego** dentro del sprite de 132×108, con (0, 0) arriba a la izquierda (la
mitad de lo que mide en el archivo). El temblor, las sacudidas y la respiración no necesitan datos.
