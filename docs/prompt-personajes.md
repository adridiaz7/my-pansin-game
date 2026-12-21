# Prompt para generar personajes

Las imágenes generadas se pasan después por `tools/pixelate.mjs` (128 px, paleta cálida).
El prompt está pensado para ese proceso: fondo liso (para recortar el personaje), cuerpo entero,
formas simples (que sobrevivan a 128 px) y sin dominante sepia.

Se escribe en inglés porque los generadores siguen mejor las instrucciones en ese idioma.
Solo cambian los campos entre [CORCHETES].

## Plantilla

```
Full-body character illustration for a 2D video game sprite.
Character: [QUIÉN ES: edad, complexión, rasgos de la cara, pelo].
Clothing: [ROPA: prendas, colores y materiales].
Expression: [EXPRESIÓN].

Framing: a single character, standing in a relaxed neutral pose, three-quarter view
turned slightly to the left, the whole body visible from the top of the head to the
shoes, centered, filling about 85% of the image height, with a small empty margin
above the head and below the feet. Arms and hands clearly separated from the body
when possible.

Style: warm storybook caricature illustration with bold, simple shapes and a clear,
readable silhouette. Exaggerated proportions: large head, expressive face, big nose,
chunky hands. Simplified details: no fine patterns or tiny accessories; any pattern
(checks, stripes) must be large and bold. Soft cel-style shading with 2 or 3 tones
per material. Warm earthy colors: toasted browns, mustard, cream, flour white,
muted greys.

Lighting: one soft warm light from the upper left, gentle shadows on the right side.
No rim light, no glow, no dramatic contrast.

Background: completely flat, uniform light grey (#D8D8D8). No gradient, no texture,
no floor, no cast shadow, no vignette, no props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

## Ejemplo (el jefe / Pansín)

```
Character: a short, stout middle-aged baker, round face with a double chin, big
bulbous red nose, thick curly black mustache with upturned ends, heavy eyebrows,
small droopy eyes, black curly hair on the sides.
Clothing: dark brown flat cap, mustard yellow shirt with large brown checks, sleeves
rolled down, dark brown wool waistcoat with three buttons, dark grey trousers,
brown leather shoes.
Expression: calm, slightly tired, friendly.
```

## Variantes del mismo personaje (expresiones)

Adjuntando la imagen ya generada del personaje:

```
Same character, same pose, same framing, same colors and same background.
Change only the facial expression to: [angry / happy / impatient / surprised].
```

## Prompt negativo (solo para Stable Diffusion / Fooocus)

```
pixel art, photo, photorealistic, 3d render, blurry, cropped, cut off feet,
multiple characters, gradient background, textured background, floor shadow,
sepia, film grain, paper texture, frame, text, watermark, extra fingers
```

## Por qué así (para no "arreglarlo" sin querer)

- **No se pide "pixel art"**: los generadores producen falso pixel art con una rejilla
  irregular que se pixela mal. El script hace ese paso mejor.
- **Fondo gris liso**: el script recorta el fondo rellenando desde los bordes y lo usa
  como referencia para el balance de blancos.
- **Sin sepia ni textura de papel**: el original de prueba tenía una dominante tan fuerte
  que el pantalón "gris" era marrón.
- **Formas grandes y detalles simples**: a 128 px un cuadro de la camisa ocupa 2–3 píxeles.
- **Misma pose, luz y encuadre** en todas: es lo que más ayuda a la coherencia, más que
  cualquier ajuste posterior.

## Para que todos salgan con el mismo estilo

1. Genera primero el personaje "maestro" (el jefe) con este prompt.
2. En cada personaje nuevo, **adjunta ese maestro como referencia de estilo** y añade:
   `Use the attached image only as a style reference (rendering, proportions, colors, lighting). Draw a different character.`
