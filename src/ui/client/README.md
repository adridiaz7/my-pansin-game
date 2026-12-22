# Clientes en la tienda

Un cliente son **tres sprites** (tranquilo, alterado y enfadado) más una **ficha de datos**. El gesto y el
enrojecimiento ya vienen dibujados en los sprites (GUIA-ARTE §4.2); el código solo cambia de sprite y añade lo
que se mueve, y ese código es el mismo para todos.

## Cómo fluye

```
paciencia (core) → estado → efectos → Phaser
clientCycle.ts     calm      moodEffects.ts   ClientView.ts
                   upset     "qué se mueve    "textura del estado, posición,
                   angry      ahora"           sudor y humo"
```

En cada fotograma, `ShopScene` pide al reloj cuánto tiempo de juego ha pasado (nada si está en pausa),
avanza el ciclo y le dice a la vista el estado y el instante. La paciencia no sabe nada de dibujos.

| Archivo | Qué hace |
|---|---|
| `clientCycle.ts` | El cliente de prueba: espera, se hunde tras el mostrador al agotarse y vuelve. |
| `moodEffects.ts` | Para un estado y un instante: respiración (onda suave), temblor y sacudidas (a saltos), sudor y humo. |
| `effectShapes.ts` | La forma de la gota y de las bocanadas. |
| `ClientView.ts` | La única pieza con Phaser. |
| `clientArt.ts` | El tipo de la ficha y el tamaño del sprite. |
| `clients/` | Una ficha por cliente. |

Todo salvo `ClientView.ts` es lógica sin Phaser y tiene tests.

El sudor y el humo se pintan con `Graphics`, con relleno plano de la paleta y contorno de tinta. El cliente
nunca se mueve hacia arriba, así su base no asoma por encima del mostrador.

## Ver un personaje sin programar nada

Con `npm run dev`, abre `?client=monja`: ese personaje ocupa el sitio de la abuela. Vale cualquiera que tenga su
`<nombre>_tranquilo.png` en `assets/sprites`. El estado que aún no esté dibujado usa el tranquilo, y sin ficha no
salen el sudor ni el humo. Se combina con los microjuegos: `?client=monja&microgame=_plantilla`.

## Añadir un cliente

1. Genera sus sprites con `node tools/comic.mjs <nombre>` (GUIA-ARTE §4.1).
2. Crea `clients/<nombre>.ts` con la ficha.
3. Carga sus tres sprites en `PreloadScene` (`this.load.image(ficha.sprites.calm, url)`, etc.).
4. Créalo en la escena con `new ClientView(this, ficha, centroX, COUNTER_TOP.normal)`. De momento `ShopScene`
   usa `abuela` directamente.
5. Mira los tres estados en el navegador. Para el test de los sprites reales, toma de ejemplo
   `tests/unit/abuelaSprite.test.ts`.

```ts
import type { ClientArt } from '../clientArt';

export const monja: ClientArt = {
  sprites: { calm: 'monja_tranquilo', upset: 'monja_alterado', angry: 'monja_enfadado' },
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
