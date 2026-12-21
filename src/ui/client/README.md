# Clientes en la tienda

Un cliente es **una sola imagen** (la tranquila) más una **ficha de datos**. El enfado se dibuja por código
encima (GUIA-ARTE §4.2), y ese código es el mismo para todos.

## Cómo fluye

```
paciencia (core) → estado → efectos → imagen → Phaser
clientCycle.ts     calm      moodEffects.ts   composeFrame.ts   ClientView.ts
                   upset     "qué se ve       "píxel a píxel"   "textura y posición"
                   angry      ahora"
```

En cada fotograma, `ShopScene` pide al reloj cuánto tiempo de juego ha pasado (nada si está en pausa),
avanza el ciclo y le dice a la vista el estado y el instante. La paciencia no sabe nada de dibujos.

| Archivo | Qué hace |
|---|---|
| `clientCycle.ts` | El cliente de prueba: espera, se hunde tras el mostrador al agotarse y vuelve. |
| `moodEffects.ts` | Para un estado y un instante, qué cejas, boca, temblor, sudor y humo toca. |
| `geometry.ts` | Qué píxeles forman las cejas y la boca. |
| `composeFrame.ts` | Junta sprite, rojez, borrado y efectos en una imagen. |
| `ClientView.ts` | La única pieza con Phaser: sube la imagen a una textura y la coloca. |
| `clientArt.ts` | El tipo de la ficha. |
| `clients/` | Una ficha por cliente. |

Todo salvo `ClientView.ts` es lógica sin Phaser y tiene tests.

## Por qué se compone la imagen y no se usa un tinte

Un tinte de Phaser multiplica **toda** la imagen: la abuela enrojecería también el pelo y la toquilla, y saldrían
colores que no están en la paleta. Componiendo píxel a píxel se cambia solo la piel, por otro color de la paleta.
Además permite borrar las cejas originales y mantener cejas, boca y humo en la misma rejilla que el sprite
(dibujarlos encima con `Graphics` no permitiría ni recolorear ni borrar).

La imagen solo se recompone cuando cambia el dibujo; temblar o hundirse es mover la textura en píxeles enteros.

## Añadir un cliente

1. Genera su sprite con `tools/pixelate.mjs --cola` (GUIA-ARTE §4.1).
2. Crea `clients/<nombre>.ts` con la ficha. Las coordenadas son píxeles del sprite, con (0, 0) arriba a la izquierda;
   ábrelo ampliado en LibreSprite para medirlas.
3. Cárgalo en `PreloadScene` (`this.load.image(ficha.texture, url)`).
4. Créalo en la escena con `new ClientView(this, ficha, centroX, COUNTER_TOP.normal)`. De momento `ShopScene`
   usa `abuela` directamente.
5. Mira los tres estados en el navegador. Para el test del sprite real, toma de ejemplo
   `tests/unit/abuelaSprite.test.ts`.

```ts
import type { ClientArt } from '../clientArt';

export const monja: ClientArt = {
  texture: 'monja_cola',
  skin: [{ x: 40, y: 25, width: 45, height: 45 }],
  brows: {
    lines: [
      { outerX: 42, innerX: 52, y: 40 },
      { outerX: 72, innerX: 61, y: 40 },
    ],
    erase: [{ area: { x: 43, y: 35, width: 9, height: 5 }, colors: ['a09a92'], fill: 'ecb891' }],
  },
  mouth: { x: 57, y: 60, halfWidth: 7 },
  sweat: { x: 72, y: 24 },
  smoke: [
    { x: 40, y: 48, direction: -1 },
    { x: 84, y: 48, direction: 1 },
  ],
};
```

Los números del ejemplo son inventados: hay que medirlos en el sprite.

| Campo | Qué es | Si se omite |
|---|---|---|
| `texture` | Clave de la imagen cargada. Obligatorio. | — |
| `skin` | Rectángulos donde los colores de piel se vuelven rojos. Lo que no es color de piel no cambia. | No enrojece. |
| `brows.lines` | Dos cejas: `outerX` (sien), `innerX` (nariz) e `y` (fila inferior junto a la nariz). Sin `brows` no hay cejas nuevas. | Sin cejas de enfado. |
| `brows.erase` | Zonas donde borrar las cejas originales: los `colors` de `area` pasan a `fill`. | Se ven las originales bajo las nuevas. |
| `mouth` | Centro (`x`, `y`) y `halfWidth`, la media anchura al gritar. | Sin boca de enfado. |
| `mouth.erase` | Igual que en las cejas. | La boca original puede asomar. |
| `sweat` | Esquina superior izquierda de la gota. | Sin sudor. |
| `smoke` | Puntos de salida y hacia dónde va cada uno (`-1` izquierda, `1` derecha). Puede haber uno solo. | Sin humo. |

El temblor, las sacudidas y la respiración no necesitan datos: los tienen todos.

Cosas a tener en cuenta:

- El crema `f7dcc0` no se enrojece, porque en la abuela es también el pelo blanco.
- Colores en hexadecimal sin `#`, siempre de la paleta.
- El humo cabe hasta unos 24 px a cada lado del sprite (`FRAME_PADDING`). Por arriba no hay margen: una salida de
  humo muy alta se cortaría.
