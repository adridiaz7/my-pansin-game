# Prompts de imágenes — Pansín

> Listos para copiar y pegar. Las reglas y sus porqués están en `docs/GUIA-ARTE.md` §4.3.
> Contiene personajes (§1–7), objetos (§8), fondos (§9), microjuegos (§10), intro (§11), jefes (§12), la segunda tanda de microjuegos (§13), la segunda ronda de clientes (§14) la tercera tanda de microjuegos (§15) y el repaso final (§16). Se amplía según se añaden cosas al juego.

## Cómo usarlos (personajes)
1. Abre un **chat nuevo** en Gemini por cada personaje.
2. Adjunta `ref/personajes/pansin.png` (el original) y pega el prompt entero.
3. Guarda la imagen en `ref/personajes/` con el nombre indicado.
4. Crea su ficha en `tools/personajes/` y conviértela al estilo del juego.

```bash
node tools/comic.mjs rana
```

**Antes de darla por buena:** cejas relajadas, ojos grandes, boca despejada, y lo gracioso de cintura para arriba.

---

## Aprovechar el límite de Gemini
Cada cuenta tiene un número limitado de imágenes, y un retoque gasta lo mismo que una imagen nueva. Por eso **la primera versión se queda tal cual** salvo que tenga un fallo técnico que el código no pueda arreglar.

- **Se deja y se arregla al pasarla a cómic** (ficha y `tools/comic.mjs`) **o al montarla en el juego:** color, contraste, brillo, tamaño, márgenes, posición, giro y detalles que sobran.
- **Se repite solo si no se puede usar:** falta una pieza o una pose, algo sale cortado o pegado a otra cosa, no se reconoce, o el fondo no se puede separar del dibujo.
- **En una lámina con una pieza mala**, antes de repetir se mira si el juego puede pasar sin ella o sacarla de otra.
- **Ante la duda, no se repite:** se apunta y se decide al verla en el juego. Los puntos de «Comprueba» de cada prompt se juzgan con este mismo criterio.

---

## Plantilla general (personajes)
Cambia lo que va entre corchetes.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: [WHO + ONE or TWO very exaggerated features]. Oversized head, about one third of the total height.
Large, clearly visible eyes. Eyebrows and mouth area clear and
unobstructed.
Clothing: [CLOTHES with colors].
Expression: calm, deadpan, completely serious despite looking ridiculous, relaxed
eyebrows, not angry.

Framing: a single character, standing, [HANDS / POSE, objects at chest height],
three-quarter view turned slightly to the left, both eyes visible, whole body visible
from head to feet, centered, filling about 85% of the image height, small margin above
and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, big nose, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
dark browns, mustard, cream, with [ACCENT COLOR] as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

---

## 1. Monja culturista
Guardar como `monja.jpeg` · imagen ya generada

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: a sweet elderly nun with an absurdly muscular bodybuilder physique: gigantic
arms like hams, huge round shoulders, very wide back, tiny legs. Small round kind face,
rosy cheeks, big round nose. Large, clearly visible eyes. Thick grey eyebrows.
Eyebrows and mouth area clear and
unobstructed.
Clothing: traditional long dark brown nun's habit, modest and fully covering her body,
with the sleeves ripped off at the shoulders by her muscles, dark brown veil with a warm
cream band around the face, wide cream collar, rope belt, one large simple mustard wooden
cross necklace, brown sandals.
Expression: calm, sweet, innocent smile, completely unaware of how strong she looks.

Framing: a single character, standing, flexing one huge arm, the other fist resting on her belly,
three-quarter view turned slightly to the left, both eyes visible, whole body visible
from head to feet, centered, filling about 85% of the image height, small margin above
and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, big nose, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
dark browns, mustard, cream, with brick red as a small accent on the cheeks.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

---

## 2. Gallina con bolso y perlas
Guardar como `gallina.jpeg` · imagen ya generada

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: a plump, haughty old hen standing upright like a posh neighborhood lady, warm
golden-cream feathers, big mustard beak, small brick red comb styled like a fancy hairdo,
wings used as arms. Oversized head, about one third of the total height. Large, clearly
visible round eyes with thin, high, arched dark eyebrows. Eyebrows and beak area clear
and unobstructed.
Clothing: big pearl necklace, dark brown coat with a wide fur collar, large mustard
handbag.
Expression: calm, deadpan, snobbish and unimpressed, relaxed raised eyebrows, not angry.

Framing: a single character, standing, clutching the handbag at chest height with both wings, just
below the pearls,
three-quarter view turned slightly to the left, both eyes visible, whole body visible
from head to feet, centered, filling about 85% of the image height, small margin above
and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, feathers painted as large soft masses.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
dark browns, mustard, cream, with brick red as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

---

## 3. Hámster mafioso
Guardar como `hamster.jpeg`

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: a tiny, very fat hamster standing upright like a feared old crime boss, golden
brown and cream fur, enormous cheeks stuffed with food, small round ears, pink nose, two
big front teeth. Oversized head, about half of the total height. Large, clearly visible
half-closed eyes, thick dark eyebrows. Eyebrows and mouth area clear and unobstructed.
Clothing: dark grey pinstripe suit with huge shoulder pads, cream shirt, wide mustard
tie, dark brown fedora hat tilted back so the eyebrows are visible, big gold ring.
Expression: calm, deadpan, bored and powerful, relaxed eyebrows, not angry.

Framing: a single character, standing, one paw holding a long sugar-coated churro at chest height like
a cigar, away from the face, the other paw on his lapel,
three-quarter view turned slightly to the left, both eyes visible, whole body visible
from head to feet, centered, filling about 85% of the image height, small margin above
and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Fur painted as large soft masses.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
golden brown, cream, cool dark grey, with mustard as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no smoke, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

---

## 4. Rana en albornoz
Guardar como `rana.jpeg` · imagen ya generada

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: a fat, glamorous frog standing upright like a retired opera diva, olive mustard
skin with a cream belly, very wide mouth, several chins. Oversized head, about one third of the total height.
Large, clearly visible bulging eyes with heavy eyelids and thick dark
eyebrows. Eyebrows and mouth area clear and
unobstructed.
Clothing: plush brick red bathrobe with a wide cream collar, cream towel wrapped as a
turban on the head, big mustard earrings.
Expression: calm, deadpan, bored and superior, relaxed eyebrows, not angry.

Framing: a single character, standing, one hand elegantly holding a glass of dark wine at chest height,
the other hand on the collar of the robe,
three-quarter view turned slightly to the left, both eyes visible, whole body visible
from head to feet, centered, filling about 85% of the image height, small margin above
and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
olive mustard, dark browns, cream, with brick red as the accent. No bright green.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

---

## 5. Váter con ojos
Guardar como `vater.jpeg` · imagen ya generada

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: a living old-fashioned toilet standing upright like a distinguished gentleman,
clean warm cream porcelain. The raised dark brown wooden lid is his forehead, with two
large, clearly visible round eyes and thick dark eyebrows on it. The bowl below it, with
its wooden seat, is his big mouth. Two chunky cream arms at the sides, two short thin
legs under the base. Face and mouth in the upper half of the image. Eyebrows and mouth area clear and
unobstructed.
Clothing: a large blue bow tie just below the bowl, a small dark brown bowler hat on top
of the lid, brown leather shoes.
Expression: calm, deadpan, dignified and polite, relaxed eyebrows, not angry.

Framing: a single character, standing, one hand holding a toilet brush upright at chest height like an
elegant walking cane, the other hand on his side,
three-quarter view turned slightly to the left, both eyes visible, whole body visible
from head to feet, centered, filling about 85% of the image height, small margin above
and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
warm cream, dark browns, mustard, with dusty blue as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no water, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

---

## 6. Bailarina barbuda
Guardar como `bailarina.jpeg` · imagen ya generada

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: a huge, burly, big-bellied ballet dancer with a massive thick dark brown beard,
very hairy arms and chest, big round nose, dark hair pulled into a tiny perfect bun on
top of the head. Oversized head, about one third of the total height. Large, clearly visible
eyes with long eyelashes, thick dark eyebrows. Eyebrows and mouth clearly visible, the
beard starts below the mouth.
Clothing: classic cream ballet leotard and a wide, stiff cream tutu worn high at the
waist, large dusty blue satin bow on the bun, blue ribbon around the neck, cream tights,
ballet shoes.
Expression: calm, deadpan, delicate and very professional, relaxed eyebrows, not angry.

Framing: a single character, standing, both hands held gracefully in front of the chest in a ballet
pose, elbows close to the body,
three-quarter view turned slightly to the left, both eyes visible, whole body visible
from head to feet, centered, filling about 85% of the image height, small margin above
and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, big nose, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
dark browns, warm cream, mustard, with dusty blue as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

---

## 7. Luchador mexicano jubilado
Guardar como `luchador.jpeg` · imagen ya generada

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: a retired old masked wrestler with an enormous round belly, saggy chest, grey
chest hair and short thick arms. Oversized head, about one third of the total height.
The mask has very large eye openings, a nose opening with a big round nose, and a wide
mouth opening. Large, clearly visible tired eyes, bushy grey eyebrows sticking out over
the mask. Eyebrows and mouth area clear and
unobstructed.
Clothing: dusty blue wrestling mask with simple bold mustard shapes around the eyes and
mouth, short mustard cape tied at the neck, huge golden champion belt worn high over the
belly, dark brown wrestling tights, checked house slippers.
Expression: calm, deadpan, proud and a bit sleepy, relaxed eyebrows, not angry.

Framing: a single character, standing, both hands resting proudly on top of his belly,
three-quarter view turned slightly to the left, both eyes visible, whole body visible
from head to feet, centered, filling about 85% of the image height, small margin above
and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, big nose, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
dark browns, mustard, cream, with dusty blue as the accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

---

## 8. Objetos

Mantienen la coherencia con los clientes porque comparten **la misma imagen de referencia, la misma luz y la misma descripción de estilo**. Después pasarán por el mismo filtro de tinta y trama.

1. Abre un **chat nuevo** y adjunta `ref/personajes/pansin.png`.
2. Pega el prompt y guarda la imagen en `ref/objetos/` con el nombre indicado.
3. Para el resto de objetos, sigue en ese mismo chat: salen más parecidos entre sí.

La conversión de objetos en `tools/comic.mjs` está pendiente; las imágenes se pueden ir generando ya.

**Antes de darlo por bueno:** se reconoce en miniatura, no hay sombra debajo y el borde se distingue bien del gris.

### Plantilla de objetos
Cambia lo que va entre corchetes.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, chunky proportions and warm colors. Draw only the object described below.
Do not copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite.
Object: [WHAT IT IS + SHAPE + COLORS + ONE exaggerated feature].

Framing: one single object, seen from the front and slightly from above, centered,
whole object visible, filling about 80% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with [ACCENT COLOR] as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The object floats on the
plain background, absolutely no shadow under it. No gradient, no texture, no table,
no plate, no hands, no face, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Square image, 1:1 aspect ratio.
```

### 8.1 Pan en rebanadas
Adjuntar `ref/objetos/barra_cocinada.jpeg` en lugar de Pansín, para que sea el mismo pan que en Cortar · guardar como `pan_rebanadas.jpeg`

```
Using the attached bread, draw the same loaf with the same crust, colors, lighting and
painterly style, now shorter and partly cut: three very thick slices leaning in front of
the rest of the loaf, showing a warm cream crumb with a few big holes. Compact shape,
almost as tall as wide. Clear silhouette, recognizable at a very small size. One single
object, centered, filling about 85% of the image, nothing touching the edges. Completely
flat, uniform light grey background (#D8D8D8), no shadow under it, no plate, no face, no text.
```

### 8.2 Barra de pan
Guardar como `barra.jpeg`

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, chunky proportions and warm colors. Draw only the object described below.
Do not copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite.
Object: one plump, slightly crooked rustic baguette placed diagonally, from the lower
left to the upper right. Golden brown toasted crust with three big diagonal cuts showing
the warm cream crumb inside. Shorter and much fatter than a real baguette.

Framing: one single object, seen from the front and slightly from above, centered,
whole object visible, filling about 80% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with toasted orange as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The object floats on the
plain background, absolutely no shadow under it. No gradient, no texture, no table,
no plate, no hands, no face, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Square image, 1:1 aspect ratio.
```

### 8.3 Magdalena
Adjuntar `ref/objetos/magdalena_base.jpeg` en lugar de Pansín, para que sea la misma que en Decorar · guardar como `magdalena.jpeg`

```
Keep exactly the same cupcake: same dome, same dusty blue paper cup, same lighting and
painterly style. Add one thick, bold zigzag of brick red cream across the dome and one
single big red cherry on top. Clear silhouette, recognizable at a very small size.
Centered, whole object visible, nothing touching the edges. Completely
flat, uniform light grey background (#D8D8D8), no shadow under it, no plate, no face, no text.
```

### 8.4 Tarta
Adjuntar `ref/objetos/tarta_base.jpeg` en lugar de Pansín, para que se parezca a la de Decorar · guardar como `tarta.jpeg`

```
Keep exactly the same two-tier cake: same shape, same warm cream frosting, same lighting and
painterly style. Add one thick, bold wavy garland of brick red cream around each tier, four
short dusty blue candles and one single big red cherry on top. Clear silhouette,
recognizable at a very small size. Centered, whole object visible, nothing touching the
edges. Completely
flat, uniform light grey background (#D8D8D8), no shadow under it, no plate, no face, no text.
```

---

## 9. Fondos

Son **dos imágenes**, porque los clientes se colocan entre ellas: detrás, la pared de la tienda; delante, el mostrador, que les tapa las piernas y sobre el que se abre el microjuego.

1. Abre un **chat nuevo** y adjunta `ref/personajes/pansin.png`.
2. Genera primero la pared. En el mismo chat, pide el mostrador, para que compartan madera y luz.
3. Guarda las dos en `ref/fondos/`.

4. Crea su ficha en `tools/fondos/` y conviértela:

```bash
node tools/comic.mjs --fondo=tienda_pared
```

### 9.1 Pared de la tienda
Imagen ya generada, en `ref/fondos/pared_tienda.jpeg`

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting and warm colors. Draw only the scenery described below. Do not copy its
character, clothes, sepia tint, background or cropping.

Background scenery for a 2D video game.
Scene: inside of a cozy, old small-town bakery, looking at the wall and the shop
entrance on the customers' side. A window on the left, a wooden door with a small bell
in the center, and wooden shelves with a few big loaves and baskets on the right. Warm
brown plaster wall.

Framing: straight frontal view, no perspective distortion. All the important elements
sit in one horizontal band across the middle third of the image; above and below there is
only plain wall. The left and right ends contain only secondary decoration. No counter,
no table and no floor visible.

Style: painterly storybook illustration with soft, rounded, sculpted volumes and chunky,
slightly crooked shapes. Smooth gradual shading. No black outlines, no line art, no flat
cel shading: shapes are separated by light and shadow. Few big simple shapes, no tiny
details. Warm earthy colors: dark browns, mustard, cream, with dusty blue as a small
accent. Slightly muted colors and low contrast, because colorful characters will be
placed in front of it.

Lighting: soft warm morning light from the left, the right side falling into warm shadow.

No people, no animals, no characters, no text, no letters, no signs, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Wide image, 21:9 aspect ratio.
```

En la pantalla solo se ve una **franja estrecha** de la pared (120 px de alto; 160 en hora punta), casi toda tapada por los clientes. Por eso lo importante va en la banda central y con formas grandes.

### 9.2 Mostrador
Imagen ya generada, en `ref/fondos/tienda_mostrador.jpeg`

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting and warm colors. Draw only the scenery described below. Do not copy its
character, clothes, sepia tint, background or cropping.

Background scenery for a 2D video game.
Scene: the empty top of an old wooden bakery counter, made of a few wide, warm brown
planks running horizontally, with a thick, lighter, rounded wooden edge along the top of
the image. A light dusting of flour and a few crumbs only near the left and right ends.

Framing: the counter top fills the whole image, seen from above by the person working
behind it, with no perspective distortion. The far edge of the counter is a straight
horizontal line across the very top of the image. The whole central area is empty and
plain. No wall, no floor, no tools, no bread, no objects.

Style: painterly storybook illustration with soft, rounded, sculpted volumes and chunky,
slightly crooked shapes. Smooth gradual shading. No black outlines, no line art, no flat
cel shading: shapes are separated by light and shadow. Few big simple shapes, no tiny
details. Warm earthy colors: dark browns, mustard, cream, with dusty blue as a small
accent. Slightly muted colors and low contrast, because colorful characters will be
placed in front of it.

Lighting: soft warm morning light from the left, the right side falling into warm shadow.

No people, no animals, no characters, no text, no letters, no signs, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Wide image, 21:9 aspect ratio.
```

---

## 10. Microjuegos

Son los dibujos grandes de cada microjuego. De momento se dibujan con formas simples, así que se pueden sustituir uno a uno, en el orden que quieras.

1. Abre un **chat nuevo** y adjunta `ref/personajes/pansin.png`.
2. Haz todos los de un microjuego en el mismo chat, para que compartan luz y color.
3. Guarda las imágenes en `ref/objetos/` con el nombre indicado.

**Las caras no van en la imagen.** Los ojos y la boca los dibuja el juego encima, porque cambian mientras juegas: la masa se queja, el pan se asusta. Por eso el frente de cada pieza tiene que quedar liso.

**Antes de darla por buena:** sin cara, de frente, entera, sin sombra debajo y sin que el color se confunda con el fondo gris.

**Microjuego: Amasar**

### 10.1 Masa
Guardar como `masa.jpeg` · barra y tarta; el juego la estira y la tiñe

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, chunky proportions and warm colors. Draw only the object described below.
Do not copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite.
Object: one big, soft, plump lump of raw bread dough, wide and low, like a sleepy pillow
sagging under its own weight. Smooth, slightly bumpy rounded outline. Warm beige-cream
dough, clearly more yellow than the background, with a light dusting of flour on top.
The whole front is smooth and empty.

Framing: one single object, seen straight from the front, centered,
whole object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details. Rich, deep, warm
earthy colors: dark browns, mustard, cream, with toasted orange as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the object. The object floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Horizontal image, 16:9 aspect ratio.
```

### 10.2 Puño del aprendiz
Guardar como `mano_puno.jpeg` · una mano; la otra es la misma, en espejo

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, chunky proportions and warm colors. Draw only the object described below.
Do not copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite.
Object: one big, chubby cartoon fist pushing straight down, as if kneading dough, with a
short piece of forearm coming from the top and a rolled-up cream shirt sleeve. Warm skin,
thick clumsy fingers, flour on the knuckles. Exactly one hand, with four fingers and one
thumb.

Framing: one single object, seen from the front, knuckles pointing down, centered,
whole object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details. Rich, deep, warm
earthy colors: dark browns, mustard, cream, with dusty blue as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the object. The object floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no face, no body, no other props,
no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Square image, 1:1 aspect ratio.
```

**Microjuego: Cortar**

### 10.3 Hogaza entera
Guardar como `hogaza.jpeg` · el juego la corta en trozos

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, chunky proportions and warm colors. Draw only the object described below.
Do not copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite.
Object: one whole, uncut, very long and chubby loaf of rustic bread, with a flat bottom and a
rounded top, almost a rounded rectangle, about twice as wide as tall. Golden brown toasted
crust, darker at the bottom, with a soft highlight along the top. The front is smooth and
even, with no cuts, no slices and no visible crumb.

Framing: one single object, seen straight from the side, perfectly horizontal, centered,
whole object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details. Rich, deep, warm
earthy colors: dark browns, mustard, cream, with toasted orange as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the object. The object floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Horizontal image, 16:9 aspect ratio.
```

### 10.4 Cuchillo de sierra
Guardar como `cuchillo.jpeg` · sigue al ratón o al dedo

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, chunky proportions and warm colors. Draw only the object described below.
Do not copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite.
Object: one absurdly big, old bread knife with a wide, slightly bent blade, big rounded
serrated teeth and a fat dark wooden handle with two brass rivets. Dark bluish steel
blade, clearly darker than the background.

Framing: one single object, seen flat from the side, placed diagonally, tip at the lower left and handle at the upper right, centered,
whole object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details. Rich, deep, warm
earthy colors: dark browns, mustard, cream, with brick red as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the object. The object floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Square image, 1:1 aspect ratio.
```

### 10.5 Tabla de cortar
Guardar como `tabla.jpeg` · va debajo de la hogaza

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, chunky proportions and warm colors. Draw only the object described below.
Do not copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite.
Object: one long, low, very thick old wooden cutting board with rounded corners, a few big
knife marks and a hole at one end. Dark brown wood with a lighter front edge. Completely
empty, with nothing on it.

Framing: one single object, seen from the front and slightly from above, perfectly horizontal, centered,
whole object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details. Rich, deep, warm
earthy colors: dark browns, mustard, cream, with mustard as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the object. The object floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Horizontal image, 16:9 aspect ratio.
```

**Microjuego: Hornear**

### 10.6 Boca del horno
Guardar como `horno_boca.jpeg` · una sola; el juego la repite 2 o 3 veces

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, chunky proportions and warm colors. Draw only the object described below.
Do not copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite.
Object: one single opening of an old stone bakery oven: a wide rounded arch made of a few
big, chunky, crooked grey-brown stones, with a flat stone ledge at the bottom. The inside
is a very dark, empty hollow with a faint warm orange glow at the bottom. No bread, no
flames and no door.

Framing: one single object, seen straight from the front, with no perspective, centered,
whole object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details. Rich, deep, warm
earthy colors: dark browns, mustard, cream, with toasted orange as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the object. The object floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Square image, 1:1 aspect ratio.
```

### 10.7 Barra cruda
Guardar como `barra_cruda.jpeg` · el juego la dora y la quema con color

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, chunky proportions and warm colors. Draw only the object described below.
Do not copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite.
Object: one short, very fat, raw and unbaked baguette of pale dough with three big diagonal
cuts near the top. Warm beige-cream color, clearly more yellow than the background, with
no toasted areas at all. The middle of the front is smooth and empty.

Framing: one single object, seen straight from the front, perfectly horizontal, centered,
whole object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details. Rich, deep, warm
earthy colors: dark browns, mustard, cream, with light mustard as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the object. The object floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Horizontal image, 16:9 aspect ratio.
```

### 10.8 Magdalena cruda
Guardar como `magdalena_cruda.jpeg` · el juego la dora y la quema con color

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, chunky proportions and warm colors. Draw only the object described below.
Do not copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite.
Object: one big, plain, unbaked cupcake with a low, rounded top of pale yellow batter in a
wide, warm beige pleated paper cup. No frosting, no cherry and no toasted areas. The
front is simple and empty.

Framing: one single object, seen straight from the front, centered,
whole object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details. Rich, deep, warm
earthy colors: dark browns, mustard, cream, with light mustard as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the object. The object floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Square image, 1:1 aspect ratio.
```

### 10.9 Bizcocho crudo en su molde
Guardar como `tarta_cruda.jpeg` · el juego lo dora y lo quema con color

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, chunky proportions and warm colors. Draw only the object described below.
Do not copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite.
Object: one round, low, dented metal cake tin full of pale yellow, unbaked batter that rises
over the rim in a big soft dome. Warm bronze-colored tin. No frosting, no cherry and no
toasted areas. The dome is smooth and empty.

Framing: one single object, seen straight from the front, centered,
whole object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details. Rich, deep, warm
earthy colors: dark browns, mustard, cream, with light mustard as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the object. The object floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Square image, 1:1 aspect ratio.
```

**Microjuego: Decorar**

### 10.10 Magdalena sin decorar
Guardar como `magdalena_base.jpeg` · la crema la pinta el jugador

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, chunky proportions and warm colors. Draw only the object described below.
Do not copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite.
Object: one big baked cupcake with a wide, tall, smooth golden brown dome in a big, dusty blue
pleated paper cup. No frosting, no cream and no cherry. The dome and the front of the cup
are clean and empty.

Framing: one single object, seen straight from the front, centered,
whole object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details. Rich, deep, warm
earthy colors: dark browns, mustard, cream, with dusty blue as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the object. The object floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Square image, 1:1 aspect ratio.
```

### 10.11 Tarta sin decorar
Guardar como `tarta_base.jpeg` · la crema la pinta el jugador

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, chunky proportions and warm colors. Draw only the object described below.
Do not copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite.
Object: one wide, chunky two-tier cake, slightly crooked: a low, very wide bottom tier and a
smaller top tier. Smooth, plain golden sponge covered with a thin, even layer of warm
cream frosting, clearly more yellow than the background. No swirls, no drips, no candles
and no cherry. The front of both tiers is clean and empty.

Framing: one single object, seen straight from the front, centered,
whole object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details. Rich, deep, warm
earthy colors: dark browns, mustard, cream, with toasted orange as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the object. The object floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Horizontal image, 16:9 aspect ratio.
```

### 10.12 Manga pastelera
Guardar como `manga.jpeg` · sigue al ratón o al dedo; la punta marca la crema

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, chunky proportions and warm colors. Draw only the object described below.
Do not copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite.
Object: one fat, overfilled cloth piping bag, twisted at the top like a candy wrapper, with a
big brass star-shaped tip. Mustard-colored cloth with one flour stain and a little brick
red cream showing at the tip.

Framing: one single object, seen from the side, placed diagonally, metal tip at the lower left, centered,
whole object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details. Rich, deep, warm
earthy colors: dark browns, mustard, cream, with brick red as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the object. The object floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Square image, 1:1 aspect ratio.
```

### 10.13 Guinda
Guardar como `guinda.jpeg` · cae al terminar

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, chunky proportions and warm colors. Draw only the object described below.
Do not copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite.
Object: one single, huge, shiny brick red cherry, slightly lopsided, with a short, thick,
curved dark brown stem and one big soft highlight.

Framing: one single object, seen straight from the front, centered,
whole object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details. Rich, deep, warm
earthy colors: dark browns, mustard, cream, with bright brick red as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the object. The object floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Square image, 1:1 aspect ratio.
```

---

## 11. Intro

El jugador entra andando en la tienda, sorprende a Pansín en el baño leyendo la carta de los secuestradores y, tras el portazo, Pansín le cuenta la historia desde el mostrador.

| Momento | Imagen |
|---|---|
| Pasos, puerta y campanilla | Ninguna: pantalla en negro y sonido |
| La tienda vacía | 11.1 |
| El baño, con la puerta abierta | 11.2 al fondo, 11.3 delante y 11.4 encima |
| ¡Portazo! | Ninguna: pantalla en negro y sonido |
| Pansín cuenta la historia | La pared y el mostrador del juego, con el Pansín de siempre, 11.5 y 11.6 |
| El secuestro | Viñetas 11.9, 11.10 y 11.11 |

1. Abre un **chat nuevo** para los fondos (11.1 y 11.2) y adjunta `ref/fondos/pared_tienda.jpeg`.
2. Abre **otro chat** para Pansín y la carta (11.3 a 11.7) y adjunta `ref/personajes/pansin_maestro.jpeg`. Aquí no vale `pansin.png`: tiene que salir el mismo Pansín que ya está en el juego.
3. Guarda cada imagen en la carpeta indicada.

**Los ojos, las cejas y el bigote los mueve el juego.** Por eso la cara tiene que verse entera, seria y sin nada delante.

**Antes de darla por buena:** se reconoce a Pansín al primer vistazo, la cabeza tiene el mismo tamaño que en la referencia y cada mano tiene cuatro dedos y un pulgar.

**El guion está en PLAN, hito 1B.** La amada (11.8) y las tres viñetas (11.9 a 11.11) ya están hechas. Cada una va en un chat nuevo, con la imagen que indica.

### 11.1 La tienda desde la entrada
Guardar como `ref/fondos/intro_tienda.jpeg` · el juego se acerca poco a poco, como si anduvieras

```
Use the attached image as a reference for the place: same bakery, same materials, same
colors, same painterly rendering and same light. Draw a different view of it, described
below. Do not copy its framing.

Background scenery for a 2D video game cutscene.
Scene: inside of a cozy, old small-town bakery, seen by a customer who has just walked in.
At the back, a long, solid wooden counter goes all the way across the room. Behind it, a
warm brown plaster wall with wooden shelves, big loaves and baskets on the left. On the
right, behind the counter, a narrow wooden door left slightly open, with warm light
coming out of the gap. Nobody is there.

Framing: straight frontal view at eye level, with no perspective distortion. The top edge of
the counter is one straight horizontal line from the left edge to the right edge of the
image, a little below the middle. The counter top is empty. The center of the wall, above
the counter, is plain and empty. A strip of old floor tiles at the bottom.

Style: painterly storybook illustration with soft, rounded, sculpted volumes and chunky,
slightly crooked shapes. Smooth gradual shading. No black outlines, no line art, no flat
cel shading: shapes are separated by light and shadow. Few big simple shapes, no tiny
details. Warm earthy colors: dark browns, mustard, cream, with dusty blue as a small
accent. Slightly muted colors, because a colorful character will be placed in front of it.

Lighting: soft warm morning light from the left, the right side falling into warm shadow.

No people, no animals, no characters, no text, no letters, no signs, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Wide image, 16:9 aspect ratio.
```

El centro de la pared va vacío porque ahí se coloca Pansín. El borde recto del mostrador permite que el juego le tape las piernas sin otra imagen.

### 11.2 El baño, desde la puerta
Guardar como `ref/fondos/intro_bano.jpeg` · sin váter: viene en la imagen de Pansín

```
Use the attached image as a reference for the place: same bakery, same materials, same
colors, same painterly rendering and same light. Draw a different view of it, described
below. Do not copy its framing.

Background scenery for a 2D video game cutscene.
Scene: a tiny, humble old bathroom at the back of the bakery, seen from outside through its
open doorway. Cream wall tiles on the lower half, warm brown plaster above, old floor
tiles. A small high window, one toilet paper roll hanging on the right wall and one flour
sack in the left corner. There is no toilet and no sink: the center is empty.

Framing: straight frontal view, with no perspective distortion. A thick wooden door frame on
the left and right edges of the image, in dark shadow. The whole central area, from the
floor to the top, is plain and empty.

Style: painterly storybook illustration with soft, rounded, sculpted volumes and chunky,
slightly crooked shapes. Smooth gradual shading. No black outlines, no line art, no flat
cel shading: shapes are separated by light and shadow. Few big simple shapes, no tiny
details. Warm earthy colors: dark browns, mustard, cream, with dusty blue as a small
accent. Slightly muted colors, because a colorful character will be placed in front of it.

Lighting: one warm light bulb from above, slightly to the left. The door frame stays dark, so
the eye goes to the center.

No people, no animals, no characters, no text, no letters, no signs, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Wide image, 16:9 aspect ratio.
```

### 11.3 Pansín en el baño
Guardar como `ref/personajes/pansin_bano.jpeg` · sin la carta, que va aparte

```
Draw exactly the same character as in the attached image: same head, same big nose, same
curly black mustache, same flat cap, same curly hair, same yellow checked shirt, brown
vest, dark grey striped trousers and brown shoes. Same drawing style, same colors and same
proportions. Only the pose changes.

Full-body character illustration for a 2D video game sprite.
Pose: sitting on an old white toilet with a wooden seat, seen from the front, back slightly
hunched. Both forearms rest on his lap, hands together in front of his belly. The long
tails of his checked shirt fall over his lap and thighs like an apron and cover them
completely. His trousers are bunched up around his ankles, showing only bare knees and
shins. Family-friendly, innocent slapstick humor, no nudity.
Expression: calm, deadpan, completely serious, as if reading the morning newspaper. Eyes open
and looking straight ahead, mustache and mouth area clear and unobstructed.

Framing: single character on the toilet, whole toilet and both shoes visible, centered, filling
about 85% of the image height, small margin above and below. Nothing in front of the
character.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no floor,
no walls, no toilet paper, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

Las manos quedan detrás de la carta, así que no importa si no salen perfectas.

### 11.4 La carta, con las manos
Guardar como `ref/objetos/carta_manos.jpeg` · se coloca encima de 11.3 y baja despacio cuando te ve

```
Use the attached image only as a style reference: same rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only the object described below. Do not
copy its character, face, background or cropping.

Single game item illustration for a 2D video game sprite.
Object: one enormous, wide sheet of old cream paper, held open from both sides like a
newspaper, seen from behind: we only see its blank back, with two soft fold lines and one
small brown coffee stain in a corner. A chubby hand holds it at the middle of the left
edge and another one at the middle of the right edge: only the four thick fingers of each
hand are visible, wrapped over the paper. No wrists and no arms.

Framing: one single object, seen straight from the front, centered, whole sheet visible, filling
about 85% of the image width, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. Few big bold shapes, clear silhouette, no tiny details.
Rich, warm earthy colors.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the object. The object floats on the plain background, absolutely no shadow under
it. No gradient, no texture, no table, no face, no body, no other props, no readable
text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Horizontal image, 4:3 aspect ratio.
```

### 11.5 Pansín con los brazos en alto
Guardar como `ref/personajes/pansin_drama.jpeg` · para los momentos dramáticos

```
Draw exactly the same character as in the attached image: same head, same big nose, same
curly black mustache, same flat cap, same curly hair, same yellow checked shirt, brown
vest, dark grey striped trousers and brown shoes. Same drawing style, same colors and same
proportions. Only the pose changes.

Full-body character illustration for a 2D video game sprite.
Pose: both arms raised wide to the sides, open hands at the height of his head, palms
forward, fingers spread, like a bad theater actor telling a tragedy. The hands do not
touch or cover the head. Exactly two hands, each with four fingers and one thumb.
Expression: calm, deadpan, completely serious, relaxed eyebrows. Only the arms are dramatic.
Eyes, mustache and mouth area clear and unobstructed.

Framing: single character, standing, three-quarter view turned slightly to the left, both eyes
visible, whole body visible from head to feet and from hand to hand, centered, nothing
touching the edges. Same head size and same head angle as in the attached image.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no floor,
no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

### 11.6 Pansín con las manos en la barriga
Guardar como `ref/personajes/pansin_barriga.jpeg` · para cuando le da un retortijón

```
Draw exactly the same character as in the attached image: same head, same big nose, same
curly black mustache, same flat cap, same curly hair, same yellow checked shirt, brown
vest, dark grey striped trousers and brown shoes. Same drawing style, same colors and same
proportions. Only the pose changes.

Full-body character illustration for a 2D video game sprite.
Pose: both chubby hands pressed against his big belly, over the vest, elbows out, knees
slightly bent and pressed together, holding on with dignity. Exactly two hands, each with
four fingers and one thumb.
Expression: calm, deadpan, trying to look normal, relaxed eyebrows. Eyes, mustache and mouth
area clear and unobstructed.

Framing: single character, standing, three-quarter view turned slightly to the left, both eyes
visible, whole body visible from head to feet and from hand to hand, centered, nothing
touching the edges. Same head size and same head angle as in the attached image.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no floor,
no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

### 11.7 La carta, arrugada (opcional)
Guardar como `ref/objetos/carta_arrugada.jpeg` · la enseña mientras cuenta la historia; puede esperar

```
Use the attached image only as a style reference: same rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only the object described below. Do not
copy its character, face, background or cropping.

Single game item illustration for a 2D video game sprite.
Object: one old sheet of cream paper, badly crumpled and then flattened again, seen from the
front. A few rows of wavy dark lines suggest handwriting, but no real letters. Near the
bottom, one big, suspicious brown stain covers the place of the signature and of a small
glued photograph: only the corner of the photo is visible.

Framing: one single object, seen straight from the front, slightly tilted, centered, whole sheet
visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. Few big bold shapes, clear silhouette, no tiny details.
Rich, warm earthy colors.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the object. The object floats on the plain background, absolutely no shadow under
it. No gradient, no texture, no table, no hands, no face, no other props, no readable
text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 3:4 aspect ratio.
```

### 11.8 La amada de Pansín
Guardar como `ref/personajes/amada.jpeg` · adjunta `ref/personajes/pansin_maestro.jpeg` · **hecha**. Es su imagen de referencia: se adjunta siempre que ella salga.

```
Use the attached image only as a style reference: same rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw a different character, described below.
Do not copy its face, clothes or pose.

Full-body character illustration for a 2D video game sprite.
Character: a middle-aged human woman built like a gorilla: huge shoulders, very long thick
arms, massive chest, no neck, short bowed legs, small head with a heavy jaw. Enormous
hands with big rough calluses. One single long eyebrow across both eyes, thin and perfectly
groomed, with razor-sharp edges. Two gigantic front teeth with a very wide gap between
them. A dark, unshaven little mustache. Long eyelashes, dark hair in a neat bun with
a small dusty blue bow. Elegant mustard dress with a cream lace collar, too tight for her.
Pose: flirty and delicate, one giant hand resting on her chest, the other on her hip.
Expression: sweet, dreamy smile showing the two front teeth. She is convinced she is
gorgeous. Eyes, eyebrow, mustache and teeth clear and unobstructed.

Framing: single character, standing, three-quarter view turned slightly to the left, whole
body visible from head to feet, centered, nothing touching the edges.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). Absolutely no shadow under the
feet. No gradient, no texture, no floor, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

### 11.9 Viñeta 1: se la llevan
Guardar como `ref/fondos/intro_vineta_1.jpeg` · adjunta `ref/personajes/amada.jpeg` · **hecha**

```
Draw exactly the same woman as in the attached image: same face, single eyebrow, gap teeth,
little mustache, bun with blue bow, mustard dress and huge arms. Same drawing style.

Comic panel for a 2D video game cutscene.
Scene: a village street at night, outside an old bakery. Three very short men with enormous
round heads carry the woman lying on her side above them, like a heavy sofa. They are
squashed under her weight, knees bent and trembling, sweat drops flying. The three men are
almost black silhouettes, only their wide eyes visible. She is delighted, posing like a
diva and waving goodbye with one giant hand.

Framing: straight side view, the whole group centered and large, readable at a small size,
nothing important near the edges.
Style: painterly storybook caricature, soft sculpted volumes, few big simple shapes, warm
earthy colors with dusty blue night shadows. One warm street lamp on the left.
No text, no letters, no speech bubbles, no frame, no weapons.
No sepia tint, no film grain, no paper texture. Wide image, 16:9 aspect ratio.
```

Salió con un marco blanco: su ficha lo recorta. Para evitarlo, añade la línea del lienzo completo de la viñeta 3.

### 11.10 Viñeta 2: él, en el váter
Guardar como `ref/fondos/intro_vineta_2.jpeg` · adjunta `ref/personajes/pansin_maestro.jpeg` · **hecha**

```
Draw exactly the same man as in the attached image: same head, nose, curly mustache, flat
cap, yellow checked shirt and brown vest. Same drawing style.

Comic panel for a 2D video game cutscene.
Scene: a tiny old bathroom at night. On the left, the man sits on an old white toilet, seen
from the front, gripping his knees, cheeks puffed, sweating with effort. His long shirt
tails cover his lap and thighs completely; only knees and shins are visible.
Family-friendly slapstick, no nudity. His eyes look sideways to the right, at a frosted
glass window. Through the glass, the dark shadows of three short men with enormous round
heads carry the shadow of a huge woman with a bun and a bow.

Framing: straight frontal view, man on the left third, bright window filling the right half,
nothing important near the edges.
Style: painterly storybook caricature, soft sculpted volumes, few big simple shapes, warm
earthy colors. One weak warm light bulb above, blue moonlight behind the window.
No text, no letters, no speech bubbles, no frame.
No sepia tint, no film grain, no paper texture. Wide image, 16:9 aspect ratio.
```

### 11.11 Viñeta 3: la nota
Guardar como `ref/fondos/intro_vineta_3.jpeg` · adjunta `ref/personajes/amada.jpeg` · **hecha**

```
Use the attached image as a reference for the woman: same face, single eyebrow, little
mustache, bun with blue bow and mustard dress. Same drawing style.

Comic panel for a 2D video game cutscene.
Scene: close-up from above of a crumpled cream ransom note on a floury wooden table. The
message is made of cut-out paper scraps with abstract marks, not real letters. Clipped to
the note, a big photograph of the woman posing like a movie star, chin on her giant
callused hand, winking, with two gigantic front teeth and a very wide gap between them.
Next to it, a small pile of gold coins.

Framing: note and photograph centered and large, the photograph takes half of the image,
nothing important near the edges.
Style: painterly storybook caricature, soft sculpted volumes, few big simple shapes, warm
earthy colors. Soft warm light from the left.
The image must fill the whole canvas: no white border, no black outline around it.
No readable text, no letters, no numbers, no speech bubbles, no frame.
No sepia tint, no film grain, no paper texture. Wide image, 16:9 aspect ratio.
```

Las viñetas se convierten con su ficha de `tools/fondos/`: `node tools/comic.mjs --fondo=historia_vineta_1`.

---

## 12. Jefes

Se generan como los clientes: **chat nuevo** con `ref/personajes/pansin.png` adjunta. Cada jefe lleva una segunda imagen con su sabotaje, que se pide **en el mismo chat** para que no cambien la cara, la ropa ni el tamaño.

Cada uno tiene además su **mundo** (§12.8 a §12.13): un fondo propio, en un chat nuevo y con la misma imagen adjunta, que se guarda en `ref/fondos/`.

**Con código, no en la imagen:** el humo, los pelos que vuelan, las palomas sin cabeza y los avisos del informático.

### 12.1 El alcalde
Guardar como `alcalde.jpeg` · imagen ya generada

El chiste es el contraste: cara de unos 30 años y ropa de un señor de 70.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: a pompous small-town mayor, a young man of about 30 who dresses like a
70-year-old grandfather. His face is clearly young: smooth very fair skin, no wrinkles,
no beard, no mustache. Two very exaggerated features: huge round chubby rosy cheeks, and
a deeply receding dark-blond hairline with a very big shiny forehead and a small tuft of
hair neatly combed back. Large, clearly visible bright blue eyes, big round nose, thick
dark-blond eyebrows, darker than his hair. Medium height, average build with a small
round potbelly. Oversized head, about one third of the total height. Eyebrows and mouth
area clear and unobstructed. No hat, no glasses.
Clothing: an elegant but very old-fashioned grandfather's three-piece suit in thick
mustard-brown tweed, slightly too big for him, trousers pulled up absurdly high over the
belly, buttoned dark brown knitted waistcoat, cream shirt buttoned up to the neck, big
burgundy bow tie, golden pocket watch chain, a wide burgundy mayor's sash with golden
edges across the chest, polished dark brown old-man shoes.
Expression: calm, deadpan, solemn and very self-important, relaxed eyebrows, closed
mouth, completely serious despite looking ridiculous.

Framing: a single character, standing very upright, chest out, both hands proudly
holding the lapels of his jacket, three-quarter view turned slightly to the left, both
eyes visible, whole body visible from head to shoes, centered, filling about 85% of the
image height, small margin above and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, big nose, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
dark browns, mustard, cream, with burgundy as the accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

### 12.2 El alcalde, comiéndose la estatua
Guardar como `alcalde_comiendo.jpeg` · en el mismo chat que 12.1 · imagen ya generada

```
Same character, same clothes, same style, lighting, framing, size and plain light grey
background. Change only the pose and the face: he is holding a big broken chunk of dark
chocolate in one chunky hand, close to his chest and not covering his face. His cheeks
are enormously stuffed with food, his closed mouth is smeared with chocolate, and his
blue eyes are wide open, looking sideways as if caught red-handed, still trying to look
dignified. No text.
```

### 12.3 El bohemio
Guardar como `bohemio.jpeg`

Los pelos que vuelan se ponen con código: sueltos en la imagen estropearían el recorte.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: a cheerful bohemian man in his forties, a bit battered by life. Deep tan brown
skin, medium height, chubby arms and a soft middle-aged belly, out of shape but not
obese. Slightly curly black hair, a little messy, in a subtle bowl shape. Three-day
stubble. Square, thick-rimmed glasses in a soft matte black, with clear lenses. Very exaggerated feature: thick black body hair on his chest, belly and forearms.
Oversized head, about one third of the total height. Large, clearly visible eyes.
Eyebrows and mouth area clear and unobstructed.
Clothing: a flamboyant fuchsia leopard-print dressing gown with large simple spots, half
open over his bare hairy chest and belly, loose mustard swim shorts down to mid-thigh, brown
flip-flops.
Expression: joyful, laughing out loud with his mouth wide open, warm and likeable.

Framing: a single character, standing, one hand resting on his belly as he laughs, the
other arm relaxed at his side.
Three-quarter view turned slightly to the left, both eyes visible, whole body visible
from head to shoes, centered, filling about 85% of the image height, small margin above
and below, nothing cropped. No patches of background enclosed between arms and body.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, big nose, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm colors: dark
browns, mustard, cream, with fuchsia as the accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

#### 12.3b Con su manía
Guardar como `bohemio_mania.jpeg`

```
Same character, same clothes, same style, lighting, framing, size and plain light grey
background. Change only the pose and the face: he is roaring with uncontrollable laughter, head tilted back a little,
mouth enormously open, eyes squeezed almost shut with a tear of joy, both hands
holding his shaking belly. No loose hairs in the air. No text.
```

### 12.4 El escritor
Guardar como `escritor.jpeg`

**Comprueba las manos:** la primera versión salió con tres. Una sujeta el libro por debajo y la otra escribe; ninguna más.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: an elegant, successful writer and psychologist, a self-assured man of 30. Tall and
slim with broad shoulders, slender face, slightly aquiline nose, medium tan skin. Dark
hair, short on the sides and longer on top, neatly styled but natural. A light, short, well-groomed beard with a mustache,
thin and not dense, the same dark color as his hair. No glasses.
Two exaggerated features: a very long, slim figure and very long, elegant hands.
Oversized head, about one third of the total height. Large, clearly visible eyes.
Eyebrows and mouth area clear and unobstructed.
Clothing: an elegant bright orange turtleneck sweater, black dress trousers, dark brown shoes.
Expression: serene and attentive, a faint closed-mouth smile, as if listening to you and
understanding you completely.

Framing: a single character, standing upright, with EXACTLY TWO ARMS AND TWO HANDS. His left
hand holds an open novel, cream pages and dark brown cover, from below at chest height. His
right hand holds a fountain pen over the page. Each hand is connected to its own orange
sleeve. No third hand, no extra fingers, no other hand near the book. The book does not cover his face. No readable writing.
Three-quarter view turned slightly to the left, both eyes visible, whole body visible
from head to shoes, centered, filling about 85% of the image height, small margin above
and below, nothing cropped. No patches of background enclosed between arms and body.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, long expressive hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm colors: dark
browns, mustard, cream, with orange as the accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

#### 12.4b Con su manía
Guardar como `escritor_mania.jpeg`

```
Same character, same clothes, same style, lighting, framing, size and plain light grey
background. Change only the pose and the face: he is writing very fast in the open book, leaning slightly over it, looking
straight at the viewer with one raised eyebrow and a sly, mischievous closed-mouth smile,
like someone who has just invented a problem for you. Exactly two
arms and two hands: one holds the book, the other holds the pen. No text.
```

### 12.5 El gigante verde y su compañera
Guardar como `gigante.jpeg`

Las pinzas son como las manos de un muñeco de construcción y la calavera es un diseño propio: se describen, sin nombrar marcas.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw completely different characters.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: two adult characters together, forming one single compact silhouette. First, a
gigantic green-skinned man, extremely tall and broad, with a strong, muscular build: big
shoulders, thick arms and a wide chest, with only a slight solid belly, a fair balance
between muscular and heavy, not fat. His skin is clearly green but soft and muted, a pale
greyish sage green, healthy. Round but firm face without chubby cheeks, dark brown goatee
joined to the mustache in a circle, square glasses with clear lenses, short, slightly curly
dark brown hair. Instead of hands he has two huge toy-figure hands: smooth, simple, C-shaped
plastic clips, like those of a building-block toy figure, in exactly the same muted green as
his skin. Not crab claws, no fingers. Second, an ordinary human woman in her thirties,
clearly an adult, very short, with normal human skin, slightly chubby cheeks and brown hair
in a ponytail. She is riding piggyback on him, holding on to his back.
Oversized head, about one third of the total height. Large, clearly visible eyes.
Eyebrows and mouth area clear and unobstructed.
Clothing: he wears a plain dark forest green T-shirt, dark green trousers and orange
boots. She wears a black short-sleeved T-shirt with one large, simple, original cartoon
pirate skull in white on the chest, grinning, with two crossed bones, plus brown trousers
and brown shoes.
Expression: he is annoyed and impatient, frowning, mouth closed, he wants his order right now.
She is calm and patient, completely used to it.

Framing: he stands facing the viewer. She peeks over his shoulder on the left side of the
image, raised high enough that her whole head and the skull on her T-shirt are clearly
visible beside his neck, one arm around his shoulders. Her head does not cover his face.
Both his clip hands are raised at chest height, fully visible, without covering her. Leave
enough space at the top and the sides so that both fit entirely.
Three-quarter view turned slightly to the left, both eyes visible, whole body visible
from head to shoes, centered, filling about 85% of the image height, small margin above
and below, nothing cropped. No patches of background enclosed between arms and body.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large heads, big noses, huge simple clip hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm colors: dark
browns, mustard, cream, with orange as the accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The characters float on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

#### 12.5b Con su manía
Guardar como `gigante_mania.jpeg`

```
Same characters, same clothes, same style, lighting, framing, size and plain light grey
background. Change only the pose and the face: he now grips one plump grey pigeon firmly in one raised
clip hand, on the right side of the image, away from both faces. The C-shaped clip is closed
around the pigeon's body like a ring: its two curved tips wrap around the front of the belly
and almost touch. The pigeon is clearly inside the clip, held tight, with its head sticking
out above and its tail and feet below. It is not resting on top of the hand, not floating
and not beside it. The pigeon is unharmed, with round, surprised eyes. He looks at the viewer with a
mischievous glare, about to throw it. She is still on his back, holding on with one arm and covering
her eyes with the other hand, embarrassed. No text.
```

### 12.6 El pirata
Guardar como `pirata.jpeg`

Si Gemini rechaza el porro, en los dos prompts: `joint` pasa a `cigarette`.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: a weary modern pirate, an adult man of 33 who looks clearly older. Medium height,
normal build with a slight potbelly. Fair skin, lightly tanned. Black shoulder-length
hair parted in the middle, falling like two curtains at the sides of his face. Only a
goatee and mustache, medium length and a little scruffy, bare cheeks. Brown eyes, normal
nose with a very slightly flattened tip. No hat. Two exaggerated features: the curtain
hair and droopy, tired eyelids.
Oversized head, about one third of the total height. Large, clearly visible eyes.
Eyebrows and mouth area clear and unobstructed.
Clothing: dark grey shirt under a black waistcoat, black trousers, a burgundy sash at the
waist with a small rum bottle tucked in it, worn black boots. No earrings, no jewelry.
Expression: subtly sad and tired of life, deadpan, relaxed.

Framing: a single character, standing, a hand-rolled joint hanging from the corner of his
mouth, both hands at chest height rolling another one. Absolutely no smoke.
Three-quarter view turned slightly to the left, both eyes visible, whole body visible
from head to shoes, centered, filling about 85% of the image height, small margin above
and below, nothing cropped. No patches of background enclosed between arms and body.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm colors: dark
browns, mustard, cream, with burgundy as the accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

#### 12.6b Con su manía
Guardar como `pirata_mania.jpeg`

```
Same character, same clothes, same style, lighting, framing, size and plain light grey
background. Change only the pose and the face: he has taken the joint out of his mouth and holds it in one hand at chest height.
His cheeks are puffed out and his lips are pursed, about to blow towards the viewer, eyes
half closed. Absolutely no smoke in the image. No text.
```

### 12.7 El informático otaku
Guardar como `otaku.jpeg`

El dibujo de la sudadera es inventado: un gato espadachín, sin parecido con ningún anime real.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: a cheerful computer programmer and anime fan, an adult man of 30 who looks slightly
younger. Medium height, chubby body, clearly noticeable under his clothes but not obese.
Fair skin, brown eyes, short brown hair in soft, subtle spikes. No beard, only a few tiny
stubble dots on the chin. Dark rectangular glasses with clear lenses.
Two exaggerated features: round rosy cheeks and a big round belly.
Oversized head, about one third of the total height. Large, clearly visible eyes.
Eyebrows and mouth area clear and unobstructed.
Clothing: a plain purple hoodie with one large, simple, original anime-style print in the
center of the chest: a cute cat swordsman, no letters. Ordinary blue jeans, dark sneakers.
Expression: happy and enthusiastic, bright eyes, closed-mouth smile.

Framing: a single character, standing, both fists raised with excitement at shoulder
height, not covering the print on his chest or his face.
Three-quarter view turned slightly to the left, both eyes visible, whole body visible
from head to shoes, centered, filling about 85% of the image height, small margin above
and below, nothing cropped. No patches of background enclosed between arms and body.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, big nose, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm colors: dark
browns, mustard, cream, with purple as the accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

#### 12.7b Con su manía
Guardar como `otaku_mania.jpeg`

```
Same character, same clothes, same style, lighting, framing, size and plain light grey
background. Change only the pose and the face: he holds a small open dark laptop at belly height, below the print on his chest,
seen from the side, and types on it with one hand while looking straight at the viewer
with a mischievous closed-mouth grin. The laptop lid has three large, simple, original
geek stickers: a twenty-sided die, a pixel-art sword and a small smiling robot. Generic
designs, no logos, no existing characters, no letters. No text.
```

### 12.14 El dormilón
Guardar como `dormilon.jpeg`

El lunar va en su mejilla izquierda, que es la derecha de la imagen.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: a man who is always asleep, even standing up, an adult man of 31 who looks a
couple of years younger. Medium height, normal build. Medium tan skin. Round, slightly oval
head with softly rounded cheeks. Short black hair and a short, neatly trimmed black beard
with a mustache. One small, round, clearly visible dark mole on his left cheek, the cheek on
the right side of the image, above the beard. Two exaggerated features: a big round sleepy
head and a huge fluffy pillow. Oversized head, about one third of the total height.
Both eyes are fully closed, two soft curved lines with visible eyelashes. Eyebrows and mouth
area clear and unobstructed.
Clothing: loose, comfortable matching pyjamas in soft blue tones, long-sleeved buttoned
shirt and long trousers, with a few big, simple, pale moons as a print. Simple dark blue
slippers. No hat, no nightcap: his short, slightly messy black hair is fully visible.
Expression: fast asleep and extremely comfortable, relaxed eyebrows, a blissful closed-mouth
smile.

Framing: a single character, standing upright while asleep, head slightly tilted to one side,
with EXACTLY TWO ARMS AND TWO HANDS. He hugs the big cream pillow against his belly with both
arms, both hands visible on the front of the pillow. The pillow does not cover his face or
his beard. No third hand, no extra fingers.
Three-quarter view turned slightly to the left, both closed eyes visible, whole body visible
from head to slippers, centered, filling about 85% of the image height, small margin above
and below, nothing cropped. No patches of background enclosed between arms and body.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, big nose, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm colors: dark
browns, mustard, cream, with soft blue as the accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no bed, no letters, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

#### 12.14b Con su manía
Guardar como `dormilon_mania.jpeg` · la nube con lo que sueña la pone el juego

```
Same character, same clothes, same mole, same style, lighting, framing, size and plain light
grey background. Change only the pose and the face: he is still fast asleep with both eyes
closed, but now he is talking in his sleep. One arm holds the pillow against his body and the
other hand is raised, lazily pointing up with one finger, as if ordering something inside his
dream. His mouth is slightly open, murmuring, with raised eyebrows and a dreamy smile. Exactly
two arms and two hands. No thought bubble, no letters. No text.
```

### 12.8 Alcalde: la asociación de vecinos
Guardar como `jefe_alcalde.jpeg`

Su retrato, repetido en la pared, se pone con código: así es siempre su misma cara.

```
Use the attached image only as a style reference: painterly rendering, soft volume and
side lighting. Draw only the scenery described below. Do not copy its character, clothes,
sepia tint, background or cropping.

Background scenery for a 2D video game.
Scene: inside of a humble small-town neighbourhood association hall, a little too solemn for
its size. Cream and burgundy walls, a small low stage with burgundy curtains at the far
right, faded paper bunting along the top, a row of folding chairs against the wall, a cork
board with blank papers, and one empty marble pedestal waiting for a statue.

Framing: straight frontal view at eye level, no perspective distortion. One single
continuous scene that fills the whole image from edge to edge, with no borders and no bars.
The most recognizable elements are in the upper third, spread across the whole width, large
and complete. The left side belongs to the same place, only simpler, with nothing in the
foreground. The lower right area is calm and empty, because a table will cover it.

Style: painterly storybook illustration with soft, rounded, sculpted volumes and chunky,
slightly crooked shapes. Smooth gradual shading. No black outlines, no line art, no flat
cel shading: shapes are separated by light and shadow. Few big simple shapes, no tiny
details. Warm colors: cream, burgundy, mustard and dark brown. Slightly muted colors and low contrast, because
colorful characters will be placed in front of it.

Lighting: warm, slightly dim indoor light from the left, the right side falling into warm shadow.

No people, no animals, no characters, no text, no letters, no signs, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Wide image, 16:9 aspect ratio.
```

### 12.9 Bohemio: la aldea de la India
Guardar como `jefe_bohemio.jpeg`

Es el único fondo con gente: figuras pequeñas y lejanas, sin detalle. Si salen grandes o en primer plano, no vale.

```
Use the attached image only as a style reference: painterly rendering, soft volume and
side lighting. Draw only the scenery described below. Do not copy its character, clothes,
sepia tint, background or cropping.

Background scenery for a 2D video game.
Scene: a lively, welcoming rural village in India at golden hour. Simple houses with painted
ochre and turquoise walls and tiled roofs in the distance, a big leafy banyan tree, strings
of marigold flowers along the top, and a wooden street-food stall with a big frying pan at
the far right. Far away, along the middle, a few tiny villagers, adults and children in
colorful everyday clothes, stand chatting and smiling: small, distant, simple shapes, drawn
with warmth and dignity, never as a joke.

Framing: straight frontal view at eye level, no perspective distortion. One single
continuous scene that fills the whole image from edge to edge, with no borders and no bars.
The most recognizable elements are in the upper third, spread across the whole width, large
and complete. The left side belongs to the same place, only simpler, with nothing in the
foreground. The lower right area is calm and empty, because a table will cover it.

Style: painterly storybook illustration with soft, rounded, sculpted volumes and chunky,
slightly crooked shapes. Smooth gradual shading. No black outlines, no line art, no flat
cel shading: shapes are separated by light and shadow. Few big simple shapes, no tiny
details. Colors: ochre, marigold orange, turquoise and dark brown, with fuchsia as a small accent. Slightly muted colors and low contrast, because
colorful characters will be placed in front of it.

Lighting: low golden light from the left, long soft shadows.

No people in the foreground, no large figures, no animals, no text, no letters, no signs, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Wide image, 16:9 aspect ratio.
```

### 12.10 Escritor: dentro de su novela
Guardar como `jefe_escritor.jpeg`

```
Use the attached image only as a style reference: painterly rendering, soft volume and
side lighting. Draw only the scenery described below. Do not copy its character, clothes,
sepia tint, background or cropping.

Background scenery for a 2D video game.
Scene: the inside of a novel, as if we had fallen into the book. The ground is a huge open cream
page, gently curved. Folded paper hills and paper trees in the distance, a giant inkwell
and a giant fountain pen standing like a tower at the far right, soft ink stains in the
cream sky.

Framing: straight frontal view at eye level, no perspective distortion. One single
continuous scene that fills the whole image from edge to edge, with no borders and no bars.
The most recognizable elements are in the upper third, spread across the whole width, large
and complete. The left side belongs to the same place, only simpler, with nothing in the
foreground. The lower right area is calm and empty, because a table will cover it.

Style: painterly storybook illustration with soft, rounded, sculpted volumes and chunky,
slightly crooked shapes. Smooth gradual shading. No black outlines, no line art, no flat
cel shading: shapes are separated by light and shadow. Few big simple shapes, no tiny
details. Restrained colors: cream paper, deep ink blue, with orange as a small accent. Slightly muted colors and low contrast, because
colorful characters will be placed in front of it.

Lighting: soft light from the left, like a reading lamp, gentle paper shadows.

No people, no animals, no characters, no text, no letters, no signs, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Wide image, 16:9 aspect ratio.
```

### 12.11 Gigante: la taberna de fantasía
Guardar como `jefe_gigante.jpeg`

```
Use the attached image only as a style reference: painterly rendering, soft volume and
side lighting. Draw only the scenery described below. Do not copy its character, clothes,
sepia tint, background or cropping.

Background scenery for a 2D video game.
Scene: inside of a big fantasy tavern used for role-playing games. Dark stone and thick wooden
beams, a round green stained-glass window without figures, a large blank parchment map on
the wall, a shelf with thick closed books and one giant twenty-sided die with blank faces
at the far right.

Framing: straight frontal view at eye level, no perspective distortion. One single
continuous scene that fills the whole image from edge to edge, with no borders and no bars.
The most recognizable elements are in the upper third, spread across the whole width, large
and complete. The left side belongs to the same place, only simpler, with nothing in the
foreground. The lower right area is calm and empty, because a table will cover it.

Style: painterly storybook illustration with soft, rounded, sculpted volumes and chunky,
slightly crooked shapes. Smooth gradual shading. No black outlines, no line art, no flat
cel shading: shapes are separated by light and shadow. Few big simple shapes, no tiny
details. Colors: dark greens, dark browns and stone grey, with orange as a small accent. Slightly muted colors and low contrast, because
colorful characters will be placed in front of it.

Lighting: flickering candlelight from the left, deep greenish shadows on the right.

No people, no animals, no characters, no text, no letters, no signs, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Wide image, 16:9 aspect ratio.
```

### 12.12 Pirata: el barco en la niebla
Guardar como `jefe_pirata.jpeg`

La niebla del fondo es quieta: el humo de su manía va aparte, con código.

```
Use the attached image only as a style reference: painterly rendering, soft volume and
side lighting. Draw only the scenery described below. Do not copy its character, clothes,
sepia tint, background or cropping.

Background scenery for a 2D video game.
Scene: the deck of an old wooden sailing ship at night, lost in calm thick fog. A simple wooden
rail across the back, a thick mast and hanging ropes at the far right, two rum barrels, a
hanging lantern, and a pale blurry moon behind the fog.

Framing: straight frontal view at eye level, no perspective distortion. One single
continuous scene that fills the whole image from edge to edge, with no borders and no bars.
The most recognizable elements are in the upper third, spread across the whole width, large
and complete. The left side belongs to the same place, only simpler, with nothing in the
foreground. The lower right area is calm and empty, because a table will cover it.

Style: painterly storybook illustration with soft, rounded, sculpted volumes and chunky,
slightly crooked shapes. Smooth gradual shading. No black outlines, no line art, no flat
cel shading: shapes are separated by light and shadow. Few big simple shapes, no tiny
details. Colors: dark greys, blue-grey and dark brown, with burgundy as a small accent. Slightly muted colors and low contrast, because
colorful characters will be placed in front of it.

Lighting: pale moonlight from the left and a small warm glow from the lantern on the right.

No people, no animals, no characters, no text, no letters, no signs, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Wide image, 16:9 aspect ratio.
```

### 12.13 Informático: su cuarto
Guardar como `jefe_otaku.jpeg`

```
Use the attached image only as a style reference: painterly rendering, soft volume and
side lighting. Draw only the scenery described below. Do not copy its character, clothes,
sepia tint, background or cropping.

Background scenery for a 2D video game.
Scene: a messy bedroom of a computer programmer and anime fan at night. A desk with three
glowing blank monitors and an old arcade machine with a blank screen at the far right, a
shelf with simple invented toy robots, empty noodle cups, and a window with a dark city
outside.

Framing: straight frontal view at eye level, no perspective distortion. One single
continuous scene that fills the whole image from edge to edge, with no borders and no bars.
The most recognizable elements are in the upper third, spread across the whole width, large
and complete. The left side belongs to the same place, only simpler, with nothing in the
foreground. The lower right area is calm and empty, because a table will cover it.

Style: painterly storybook illustration with soft, rounded, sculpted volumes and chunky,
slightly crooked shapes. Smooth gradual shading. No black outlines, no line art, no flat
cel shading: shapes are separated by light and shadow. Few big simple shapes, no tiny
details. Colors: deep purple, dark blue and dark brown, with cyan and pink glows as accents. Slightly muted colors and low contrast, because
colorful characters will be placed in front of it.

Lighting: dark room lit by the soft glow of the screens, gentle purple shadows.

No people, no animals, no characters, no text, no letters, no signs, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Wide image, 16:9 aspect ratio.
```

### 12.15 Dormilón: su sueño entre nubes
Guardar como `jefe_dormilon.jpeg`

```
Use the attached image only as a style reference: painterly rendering, soft volume and
side lighting. Draw only the scenery described below. Do not copy its character, clothes,
sepia tint, background or cropping.

Background scenery for a 2D video game.
Scene: a dreamy night sky inside a sleeping man's dream. Big soft clouds shaped like puffy
bread dough, one gigantic golden croissant shining as the crescent moon, a few round glazed
buns glowing as stars, and a huge cosy wooden bed with thick blue blankets floating on a
cloud at the far right. The ground is a wide, calm floor of clouds.

Framing: straight frontal view at eye level, no perspective distortion. One single
continuous scene that fills the whole image from edge to edge, with no borders and no bars.
The most recognizable elements are in the upper third, spread across the whole width, large
and complete. The left side belongs to the same place, only simpler, with nothing in the
foreground. The lower right area is calm and empty, because a table will cover it.

Style: painterly storybook illustration with soft, rounded, sculpted volumes and chunky,
slightly crooked shapes. Smooth gradual shading. No black outlines, no line art, no flat
cel shading: shapes are separated by light and shadow. Few big simple shapes, no tiny
details. Colors: deep blue, soft
lavender and cream, with golden mustard as the accent. Slightly muted colors and low contrast, because
colorful characters will be placed in front of it.

Lighting: soft golden light from the croissant moon, gentle blue shadows.

No people, no animals, no characters, no text, no letters, no signs, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Wide image, 16:9 aspect ratio.
```

### 12.16 Las mesas de los jefes
Sobre qué se juega con cada jefe. Se guardan en `ref/fondos/`.

Un chat nuevo por mesa, **con el fondo de ese jefe adjunto** (no `pansin.png`), para que copie su luz y sus colores: primero
hay que tener el fondo. En el mismo mensaje se pegan el **bloque común** y, debajo, el de la mesa.

**Antes de dar una por buena:** se ve de frente, está entera sobre el gris, los adornos se quedan en el borde y el centro
está vacío y casi liso. Si el centro distrae, los objetos del juego no se leen.

**Bloque común**

```
Use the attached image only as a reference for painting style, colors and light. Do not
draw its scenery. Draw only the single object described at the end.

Play surface for a 2D video game: small game objects will be placed on top of it.

Framing: one single flat, wide object seen straight from the front, almost a rectangle with
slightly uneven edges, centered, filling about 92% of the image width and height, whole and
not cropped. No perspective distortion, no tilt.
Very important: all the decoration stays in a thin band along the edges, no wider than 6%
of the image. The whole center is empty, calm and almost one single medium-dark tone, with
only a very faint texture.

Style: painterly storybook illustration with soft, rounded, sculpted volumes and chunky
shapes. Smooth gradual shading. No black outlines, no line art, no flat cel shading. Few
big simple shapes, no tiny details. Slightly muted colors and low contrast.
Lighting: soft light from the left.

Background: completely flat, uniform light grey (#D8D8D8), with no shadow, no gradient and
no floor. No people, no animals, no hands, no text, no letters, no numbers, no frame.
Neutral white balance: no sepia tint, no film grain.
Horizontal image, 3:2 aspect ratio.
```

**Alcalde: mesa de plenos** · `mesa_alcalde.jpeg`

```
Object: the top of a solemn town council table, covered by a burgundy velvet cloth with a
golden trim along the edges and short golden fringes hanging at the bottom. The velvet in
the center is plain deep burgundy.
```

**Bohemio: tela india** · `mesa_bohemio.jpeg`

```
Object: an Indian block-printed cotton cloth hanging from a thin rope by a few wooden
clothes pegs along its top edge, with a dark teal border of simple marigold orange and
cream flowers and short cream fringes at the bottom. The center is plain blue-green teal.
No fuchsia and no orange in the center.
```

**Escritor: página de su novela** · `mesa_escritor.jpeg`

```
Object: one huge blank page of an old book, with softly curled corners, slightly worn edges
and a few deep blue ink stains only near the corners. The center is plain, clean, slightly
darkened cream paper, with no lines and no writing.
```

**Gigante: mapa de rol** · `mesa_gigante.jpeg`

```
Object: a big old parchment map unrolled over a dark tavern table, with worn, slightly
burnt edges, held by one small candle stub and one round stone at two corners. A few faint
painted mountains and trees only along the edges. The center is plain, empty brown-green
parchment, with no grid and no writing.
```

**Pirata: cubierta del barco** · `mesa_pirata.jpeg`

```
Object: a wide section of old wooden ship deck, made of a few broad horizontal planks in
dark blue-grey brown, framed by a thick rope along the edges with one knot at each corner.
The planks in the center are plain and smooth, with very soft joints.
```

**Informático: pantalla del ordenador** · `mesa_otaku.jpeg`

```
Object: one huge old chunky computer monitor seen exactly from the front, with a thin
rounded dark purple plastic casing, two small round buttons and one tiny cyan light at the
bottom edge. The switched-on screen fills almost everything and shows only plain, empty,
soft dark blue, slightly lighter at the edges, with no windows, no icons and no reflections.
```

**Dormilón: sábana entre nubes** · `mesa_dormilon.jpeg`

```
Object: a big soft bed sheet spread flat over a fluffy cloud, with a golden mustard piping
along the edges, a few soft folds only near the corners and small puffs of cream cloud
peeking out around the border. The center is plain, smooth, medium lavender blue.
```

---

## 13. Microjuegos, segunda tanda

Las piezas que aún se dibujan con formas. Se guardan en `ref/objetos/`, salvo que se diga otra cosa. Un chat nuevo por microjuego, con
`ref/personajes/pansin.png` adjunta.

**Antes de dar una por buena:** está entera, sin sombra ni texto, el borde se distingue del gris y, en las láminas, las
piezas no se tocan. La cara solo va en las palomas, en Pansín y en el gato de porcelana; en lo demás la dibuja el juego.

**Microjuego: Equilibrar**

### 13.1 Profiterol
Guardar como `profiterol.jpeg` · la cara la pone el juego

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one round, plump cream
puff with a glossy dark chocolate cap dripping over the top third. Golden brown choux
pastry, slightly lopsided, almost a perfect ball. The front below the chocolate is smooth
and empty.

Framing: one single object, seen straight from the front, centered, whole object visible,
filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with dark
chocolate as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 13.2 Bandeja con la mano
Guardar como `bandeja_mano.jpeg` · la torre se apila encima

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one chubby cartoon hand
with a rolled-up cream shirt sleeve, coming straight up from below and holding a wide,
thin, perfectly horizontal dented metal serving tray on its fingertips. Dark pewter tray,
completely empty. Exactly one hand, with four fingers and one thumb.

Framing: one single object, seen straight from the front, the tray as a thin flat line at
the top, centered, whole object visible, filling about 85% of the image, nothing touching
the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with dusty blue
as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no face, no body, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
16:9 aspect ratio.
```

### 13.3 Calcetín sudado
Guardar como `calcetin.jpeg` · sale también entre los trastos de Buscar

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one old, sweaty,
stretched-out wool sock, limp and curved like a letter L, with a darned patch on the heel
and another on the toe. Faded olive green with two cream stripes at the top.

Framing: one single object, seen flat from the side, centered, whole object visible,
filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with olive green
as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

**Microjuego: Espantar**

### 13.4 Paloma: cuatro poses
Guardar como `paloma_poses.jpeg` · andando (2), picando y volando despeinada

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Exactly the same crazy city pigeon in four poses. A
plump grey pigeon with a big round head, huge bulging mismatched eyes, a short mustard
beak and thin orange legs. Top left: walking, left leg forward. Top right: walking, right
leg forward. Bottom left: head thrown far back, about to peck. Bottom right: flying
backwards after a slap, wings open, feathers ruffled, dizzy eyes.

Framing: exactly four drawings of the same bird in a 2 by 2 grid, all four seen from the
side, facing left. Every item is whole, about the same size, and clearly separated from
the others by a wide empty gap of plain background. Nothing overlaps, nothing touches the
edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with muted
blue-violet on the neck as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no other props, no text,
no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 13.5 Paloma gorda y mensajera
Guardar como `paloma_especiales.jpeg` · en el mismo chat que la anterior

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Two pigeons in exactly the same style as the crazy
pigeon above. Left: an enormously fat grey pigeon, round as a ball, tiny legs, smug
half-closed eyes. Right: a slim, elegant white pigeon with calm, proud eyes, a dusty blue
mail carrier cap and a closed cream envelope in its beak.

Framing: exactly two birds side by side, both seen from the side, facing left. Every item
is whole, about the same size, and clearly separated from the others by a wide empty gap
of plain background. Nothing overlaps, nothing touches the edges, no grid lines, no
labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with dusty blue
as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no other props, no text,
no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
16:9 aspect ratio.
```

### 13.6 Paloma glotona
Guardar como `paloma_glotona.jpeg` · en el mismo chat; cuando se come el pan

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: the same crazy grey
pigeon after swallowing a whole loaf of bread: its body is stretched into a very long,
horizontal bread-loaf shape, with the bumps of the loaf showing under the feathers. Small
head on top, eyes closed with pleasure, tiny legs hanging.

Framing: one single object, seen from the side, facing right, centered, whole object
visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with muted
blue-violet on the neck as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no other props, no text,
no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
16:9 aspect ratio.
```

### 13.7 Pan redondo
Guardar como `pan_redondo.jpeg` · el que quieren picar; la cara la pone el juego

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one tall, chubby
round-topped loaf of rustic bread, a dome with a flat bottom, a little wider than tall.
Golden brown crust with three short cuts on the very top. The front is smooth and empty.

Framing: one single object, seen straight from the front, centered, whole object visible,
filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with toasted
orange as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 13.8 Mano abierta
Guardar como `mano_abierta.jpeg` · da el manotazo y empuja la puerta de Aguantar; la otra es la misma, en espejo

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one big, chubby cartoon
left hand, open and flat, seen from the back, fingers together pointing up, with a short
piece of forearm and a rolled-up cream shirt sleeve at the bottom. Warm skin, thick clumsy
fingers, flour on the knuckles. Exactly one hand, with four fingers and one thumb.

Framing: one single object, seen straight from the front, centered, whole object visible,
filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with dusty blue
as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no face, no body, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Vertical image, 2:3
aspect ratio.
```

**Microjuego: Buscar**

### 13.9 Gafas y dos remates
Guardar como `buscar_gafas.jpeg` · la imitación sin cadenita la saco yo de la buena

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Top row: a pair of red cat-eye granny glasses with a
thin golden chain hanging from one side only; a pair of old diving goggles; a pair of joke
glasses with a big fake nose and mustache. Bottom row: a single golden monocle with a
cord; two fried eggs joined side by side; one corn cob without leaves.

Framing: exactly six objects in a grid of 3 columns by 2 rows, seen straight from the
front. Every item is whole, about the same size, and clearly separated from the others by
a wide empty gap of plain background. Nothing overlaps, nothing touches the edges, no grid
lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with bright red
as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
16:9 aspect ratio.
```

### 13.10 Dentadura e imitaciones
Guardar como `buscar_dentadura.jpeg` · la imitación sin diente de oro la saco yo

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Top left: a set of false teeth with pink gums, slightly
open, with exactly one big gold tooth in front. Top right: a pair of thick, red wax lips.
Bottom left: an old silver harmonica. Bottom right: a set of plastic vampire fangs with
pink gums.

Framing: exactly four objects in a 2 by 2 grid, seen straight from the front. Every item
is whole, about the same size, and clearly separated from the others by a wide empty gap
of plain background. Nothing overlaps, nothing touches the edges, no grid lines, no
labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with gold as a
small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no complete faces, no
other props, no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 13.11 Rosario e imitaciones
Guardar como `buscar_rosario.jpeg` · la imitación sin cruz la saco yo; las salchichas valen de remate

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. All four form a closed loop of a similar size. Top left:
a chunky dark wooden bead rosary with a big plain golden cross hanging at the bottom. Top
right: a necklace of big cream pearls. Bottom left: a loop of small tied sausages. Bottom
right: one big baked pretzel.

Framing: exactly four objects in a 2 by 2 grid, seen straight from the front. Every item
is whole, about the same size, and clearly separated from the others by a wide empty gap
of plain background. Nothing overlaps, nothing touches the edges, no grid lines, no
labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with gold as a
small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 13.12 Máscara e imitaciones
Guardar como `buscar_mascara.jpeg` · la de colores al revés la saco yo; el calzoncillo sale también entre los trastos

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Top left: an empty Mexican wrestling mask, bright blue
with big golden flames around the eye holes. Top right: big old-fashioned cream underpants
with faded pink hearts. Bottom left: a blue padded sleeping mask with an elastic band.
Bottom right: a black bandit eye mask with ribbons.

Framing: exactly four objects in a 2 by 2 grid, seen straight from the front. Every item
is whole, about the same size, and clearly separated from the others by a wide empty gap
of plain background. Nothing overlaps, nothing touches the edges, no grid lines, no
labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with bright blue
as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no heads, no people, no
other props, no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 13.13 Trastos 1
Guardar como `trastos_1.jpeg` · apagados, para que destaque lo que se busca

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Everything is old, dusty and in muted, faded colors. Top
left: a faded yellow rubber duck. Top right: a chipped grey porcelain cat head ornament.
Bottom left: a stiff, dried orange-brown fish. Bottom right: a wedge of old cheese with
big holes.

Framing: exactly four objects in a 2 by 2 grid, seen straight from the front. Every item
is whole, about the same size, and clearly separated from the others by a wide empty gap
of plain background. Nothing overlaps, nothing touches the edges, no grid lines, no
labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with faded ochre
as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no people, no other
props, no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 13.14 Trastos 2
Guardar como `trastos_2.jpeg` · en el mismo chat que Trastos 1

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Everything is old, dusty and in muted, faded colors.
Left: a small round cactus in a cracked clay pot. Center: an empty cream enamel chamber
pot with one handle. Right: a grey twin-bell alarm clock with a blank dial, without hands
or numbers.

Framing: exactly three objects in one row, seen straight from the front. Every item is
whole, about the same size, and clearly separated from the others by a wide empty gap of
plain background. Nothing overlaps, nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with faded olive
green as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no people, no other props, no text,
no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
16:9 aspect ratio.
```

**Microjuego: Cobrar**

### 13.15 Mano con el billete
Guardar como `mano_billete.jpeg` · el 500 y la cara del estornudo los pone el juego

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one enormous, chubby
cartoon hand lying flat, palm up, as a big empty plateau, coming from the upper right with
a dusty blue jacket sleeve and a cream shirt cuff. Behind the palm, held between thumb and
fingers, one huge blank green banknote with a simple border and no writing at all. Exactly
one hand, with four fingers and one thumb.

Framing: one single object, seen from the front and slightly from above, fingers pointing
left, centered, whole object visible, filling about 85% of the image, nothing touching the
edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with muted green
as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no face, no body, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
16:9 aspect ratio.
```

### 13.16 Monedas y botón
Guardar como `monedas.jpeg` · la cifra y la cara las pone el juego

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Three thick, chunky, worn coins with a raised rim and a
completely blank, smooth center, and one button. Top left: a copper coin. Top right: a
silver coin. Bottom left: a gold coin. Bottom right: a big round brown coat button with
four holes.

Framing: exactly four round objects in a 2 by 2 grid, seen straight from the front. Every
item is whole, about the same size, and clearly separated from the others by a wide empty
gap of plain background. Nothing overlaps, nothing touches the edges, no grid lines, no
labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with polished
gold as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 13.17 Bandeja
Guardar como `bandeja.jpeg` · sirve en Cobrar y debajo de las rosquillas de Espolvorear

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one long, low, dented
old metal baking tray with rounded corners and a thick raised rim. Dark pewter with a
softer highlight along the front edge. Completely empty.

Framing: one single object, seen from the front and slightly from above, perfectly
horizontal, centered, whole object visible, filling about 85% of the image, nothing
touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with warm bronze
as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
16:9 aspect ratio.
```

**Microjuego: Servir café**

### 13.18 Cafetera
Guardar como `cafetera.jpeg` · una sola pieza; la aguja la mueve el juego

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one old, chubby espresso
machine shaped like an upside-down letter L: a thick column on the left, standing on a
long, low base, and a heavy horizontal head at the top reaching to the right, with one
short nozzle pointing down near its right end. Under the head there is a big, completely
empty space where the background shows through. Brick red enamel, worn brass trims, one
round blank dial without needle or numbers.

Framing: one single object, seen straight from the front, with no perspective, centered,
whole object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with brick red as
a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 13.19 Taza grande
Guardar como `taza_grande.jpeg` · el nivel del café y la cara los pone el juego encima

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one huge, plain ceramic
coffee cup, wide at the top and narrower at the bottom, with straight sides and one thick
handle on the right, standing on a small saucer. Warm cream ceramic, clearly more yellow
than the background. The front is completely smooth and empty, with no coffee visible.

Framing: one single object, seen straight from the side, the rim as a flat horizontal
line, centered, whole object visible, filling about 85% of the image, nothing touching the
edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with mustard as a
small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

**Microjuego: Espolvorear**

### 13.20 Rosquilla sin azúcar
Guardar como `rosquilla_lisa.jpeg` · el azúcar lo echa el jugador

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one huge, plump, plain
fried doughnut ring, a wide oval with a small dark hole in the center. Deep golden brown
on top and lighter around the side. No sugar, no icing and no sprinkles.

Framing: one single object, seen from the front and from above, at about 45 degrees,
centered, whole object visible, filling about 85% of the image, nothing touching the
edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with toasted
orange as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
16:9 aspect ratio.
```

### 13.21 Azucarero
Guardar como `azucarero.jpeg` · boca abajo, porque sigue al dedo y agita

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one chubby old sugar
shaker turned completely upside down: rounded dusty blue enamel body at the top and a
dented metal cap with a few big holes at the bottom, pointing straight down. No sugar
falling.

Framing: one single object, seen straight from the front, centered, whole object visible,
filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with dusty blue
as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 13.22 Cinta
Guardar como `cinta.jpeg` · la variante en la que se mueven

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one long, low, empty
conveyor belt: a thick dark rubber belt around two chunky metal rollers, one visible at
each end. The belt is plain and even.

Framing: one single object, seen straight from the front, perfectly horizontal, centered,
whole object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with worn brass
as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
16:9 aspect ratio.
```

**Microjuego: Empaquetar**

### 13.23 Bollería desde arriba
Guardar como `empaquetar_piezas.jpeg` · cada pieza llena su hueco de la caja

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Top left: one round doughnut with dark chocolate icing
and a few big colored sprinkles. Top right: one big, square, puffy golden bun with rounded
corners and a cross cut on top. Bottom left: one short, straight, rounded rectangular
pastry bar, exactly twice as wide as tall, cut open along the top and filled with
pistachio cream. Bottom right: one croissant bent into a clear right angle, like a thick
letter L with two arms of equal length.

Framing: exactly four pastries in a 2 by 2 grid, all seen flat from directly above. Every
item is whole, about the same size, and clearly separated from the others by a wide empty
gap of plain background. Nothing overlaps, nothing touches the edges, no grid lines, no
labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with pistachio
green as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 13.24 Caja abierta
Guardar como `caja_pasteles.jpeg` · los huecos los marca el juego

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one open, empty
rectangular pastry box made of thick dusty pink cardboard: low walls, a paler, completely
smooth flat bottom, and the open lid folded back behind it as a narrow strip along the
top.

Framing: one single object, seen flat from directly above, with no perspective, edges
perfectly horizontal and vertical, centered, whole object visible, filling about 85% of
the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with dusty pink
as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
16:9 aspect ratio.
```

### 13.25 Lazo
Guardar como `lazo.jpeg` · cierra la caja al acertar

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one big, fat, floppy
ribbon bow with two round loops and two short tails. Thick cream satin ribbon with mustard
edges.

Framing: one single object, seen flat from directly above, centered, whole object visible,
filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with mustard as a
small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

**Microjuego: Aguantar la puerta**

### 13.26 Puerta del baño
Guardar como `puerta_bano.jpeg` · el juego la abre estrechándola; el pestillo va aparte, por código

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one old, tall, slightly
bulging wooden bathroom door without its frame, with a heart-shaped hole cut in the upper
half, one plain recessed panel below, two rusty hinges on the left side and no handle.
Warm dark brown wood. The heart is a real hole: the plain grey background shows through
it.

Framing: one single object, seen straight from the front, with no perspective, centered,
whole object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with worn brass
as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Vertical image, 2:3
aspect ratio.
```

### 13.27 Pansín, furioso, asomado
Guardar como `pansin_rendija.jpeg` · adjunta `pansin_maestro.jpeg` en vez de `pansin.png`

```
Draw exactly the same character as in the attached image: same face, mustache, cap,
clothes, proportions and painterly style. Only his pose and expression change.

Single game item illustration for a 2D video game sprite. Object: the man, from the waist
up, leaning forward and pushing with all his strength against something in front of him,
furious and desperate: one eye squeezed shut, the other one wide open and bulging,
clenched big teeth, sweat on his forehead. His hands are not visible.

Framing: one single object, seen from the front, centered, whole object visible, filling
about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with sickly green
light on one side as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no door, no toilet, no hands, no
other props, no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Vertical image, 2:3
aspect ratio.
```

### 13.28 Dedos de Pansín
Guardar como `pansin_dedos.jpeg` · agarrados al canto de la puerta; en el mismo chat que la anterior

```
Use the same skin color, lighting and painterly style as the man in the previous image.
Draw only what is described below.

Single game item illustration for a 2D video game sprite. Object: four thick, chubby,
hairy fingers, stacked one above the other, gripping an invisible vertical edge from the
right side, fingertips pointing left. Only the four fingers up to the knuckles: no palm,
no arm and no thumb.

Framing: one single object, seen straight from the front, centered, whole object visible,
filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with warm pink on
the knuckles as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no face, no door, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 13.29 Nube de peste
Guardar como `nube_peste.jpeg` · el juego la repite en varios tamaños

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one single, fat, puffy
cartoon stink cloud made of five or six big round lobes. Sickly olive green, darker at the
bottom, with a mustard highlight at the top. Completely opaque, with a crisp, well defined
edge.

Framing: one single object, seen straight from the front, centered, whole object visible,
filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with mustard as a
small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

**Iconos de los pedidos**

### 13.30 Taza de café
Guardar como `cafe.jpeg` · sustituye al icono provisional

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one small, very chubby
cream ceramic coffee cup on a saucer, full of dark coffee with a light foam ring. No
steam.

Framing: one single object, seen from the front and slightly from above, centered, whole
object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with dark coffee
brown as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 13.31 Caja de rosquillas
Guardar como `caja_rosquillas.jpeg` · sustituye al icono provisional

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one open dusty pink
cardboard pastry box with its lid up, overflowing with three fat sugared doughnuts, and a
cream ribbon around the front.

Framing: one single object, seen from the front and slightly from above, centered, whole
object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with dusty pink
as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 13.32 Torre de profiteroles
Guardar como `torre_profiteroles.jpeg` · adjunta también `profiterol.jpeg`, para que sean los mismos

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: a chubby, slightly
leaning pyramid of six big cream puffs with glossy dark chocolate caps, stacked in three
rows of three, two and one.

Framing: one single object, seen straight from the front, centered, whole object visible,
filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading:
shapes are separated by light and shadow. Chunky, slightly exaggerated proportions. Few
big bold shapes, clear silhouette, no tiny details: it must be recognizable at a very
small size. Rich, deep, warm earthy colors: dark browns, mustard, cream, with dark
chocolate as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no plate, no hands, no face, no other props,
no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

La guinda de Decorar también está pendiente: su prompt es el 10.13.

---

## 14. Clientes, segunda ronda
Los once elegidos (GDD §5.4). Se usan **como los personajes**: un chat nuevo por cliente, con `ref/personajes/pansin.png` adjunto. La excepción es el dibujo de un niño (§14.11), que va **sin adjunto**.

- **Todos salen tranquilos y con la boca cerrada**, también la cantante: el enfado y los gritos los dibuja el script (GUIA-ARTE §4.2).
- **Lo gracioso va de cintura para arriba**, porque el mostrador tapa el resto. El medio señor se colocará más alto, flotando, para que se vea dónde acaba.
- **Orden recomendado:** empezar por la funcionaria y la momia, que son las más sencillas, y ajustar con ellas lo que haga falta antes de seguir.

### 14.1 Funcionaria
Guardar como `ref/personajes/funcionaria.jpeg`

**Comprueba:** la ventanilla es un marco abierto, sin cristal ni letras, y no le tapa las cejas ni la boca.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: a bored middle-aged female civil servant who carries her own office counter
window everywhere: a chunky wooden service-window frame hangs from two shoulder straps
in front of her chest, like a tray, with a tiny brass bell on its ledge. Enormous stiff
brown beehive hairdo. Oversized head, about one third of the total height. Large,
clearly visible eyes. Eyebrows and mouth area clear and unobstructed.
Clothing: mustard cardigan buttoned to the neck, cream blouse, dark brown skirt,
sensible shoes, reading glasses hanging from a cord on her chest.
Expression: calm, deadpan, infinitely bored, heavy eyelids, closed mouth, relaxed
eyebrows, not angry.

Framing: a single character, standing, one hand holding a big wooden rubber stamp at
chest height, the frame below her chin and never covering her face, three-quarter view
turned slightly to the left, both eyes visible, whole body visible from head to feet,
centered, filling about 85% of the image height, small margin above and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, big nose, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
dark browns, mustard, cream, with brick red on the lips as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no letters, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

### 14.2 Abuelo de la radio
Guardar como `ref/personajes/abuelo_radio.jpeg`

**Comprueba:** el transistor se ve entero junto a la oreja, sin tapar la cara.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: a tiny skinny old man with gigantic ears, holding an absurdly large old
transistor radio pressed against one ear, its long antenna bent. Bald head, bushy white
eyebrows, huge nose. Oversized head, about one third of the total height. Large, clearly
visible eyes. Eyebrows and mouth area clear and unobstructed.
Clothing: knitted mustard vest, cream shirt, dark brown trousers pulled up to his
armpits with a belt, brown flat slippers, brick red football scarf.
Expression: calm, deadpan, extremely concentrated on the match, closed mouth, relaxed
eyebrows, not angry.

Framing: a single character, standing, one hand holding the radio against his far ear,
the other hand raised at chest height asking for silence, three-quarter view turned
slightly to the left, both eyes visible, whole body visible from head to feet, centered,
filling about 85% of the image height, small margin above and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, big nose, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
dark browns, mustard, cream, with brick red as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no letters, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

### 14.3 Buzo
Guardar como `ref/personajes/buzo.jpeg`

**Comprueba:** el pez es la única cara, grande y centrada en el cristal. Los enfados se le dibujan a él.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: an old-fashioned deep-sea diver whose huge round brass helmet is full of
water, and inside, instead of a human head, there is one big fat orange fish that is
clearly in charge of the suit. The fish is the only face: large, facing the viewer in
three-quarter view, filling most of the big round front window. Oversized head, about
one third of the total height. The fish has large, clearly visible human-like eyes,
thick dark eyebrows and a wide mouth, all clear and unobstructed. The front window is
clean, with no bars and almost no reflections.
Clothing: heavy baggy canvas diving suit in mustard brown, big brass collar with a few
chunky bolts, thick gloves, lead boots.
Expression: calm, deadpan, very dignified, closed mouth, relaxed eyebrows, not angry.

Framing: a single character, standing, holding a small shopping basket at chest height
with both gloves, three-quarter view turned slightly to the left, both eyes of the fish
visible, whole body visible from head to feet, centered, filling about 85% of the image
height, small margin above and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, big nose, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
dark browns, mustard, cream, with muted teal water as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no letters, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

### 14.4 Momia de papel higiénico
Guardar como `ref/personajes/momia.jpeg`

**Comprueba:** el papel es crema cálido, no blanco: si se parece al gris del fondo, el recorte se lo come.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: an egyptian mummy wrapped entirely in toilet paper instead of bandages, with
a large toilet paper roll still attached and hanging from one wrist, a loose end
trailing. Chubby body. The face is an open gap in the wrapping. Oversized head, about
one third of the total height. Large, clearly visible eyes. Eyebrows and mouth area
clear and unobstructed.
Clothing: only wide, loose, soft strips of warm cream-beige toilet paper, clearly darker
and warmer than the background, with deep brown shadows between the strips; one strip
tied as a neat bow on top of the head.
Expression: calm, deadpan, slightly suspicious, protective of its paper, closed mouth,
relaxed eyebrows, not angry.

Framing: a single character, standing, hugging the hanging toilet paper roll against its
chest with both hands, three-quarter view turned slightly to the left, both eyes
visible, whole body visible from head to feet, centered, filling about 85% of the image
height, small margin above and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, big nose, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
dark browns, mustard, cream, with mustard as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no letters, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

### 14.5 Mago al revés
Guardar como `ref/personajes/mago.jpeg`

**Comprueba:** manda el conejo. El mago es pequeño, asoma del sombrero y su cara no compite con la del conejo.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: a large, plump, self-important cream-brown rabbit standing upright like a
stage magician, long ears, pulling a tiny embarrassed human magician out of a black top
hat by the collar. The rabbit is the main character and by far the biggest; the tiny
magician is only a small prop peeking out of the hat. Oversized head, about one third of
the total height. Large, clearly visible eyes. Eyebrows and mouth area clear and
unobstructed.
Clothing: the rabbit wears a dark brown tailcoat, cream shirt, mustard bow tie and a
brick red cape.
Expression: the rabbit is calm, deadpan, professional and proud, closed mouth, relaxed
eyebrows, not angry.

Framing: a single character, the rabbit standing, holding the upside-down top hat at
chest height with one paw and lifting the tiny magician by the collar with the other,
well below its own face, three-quarter view turned slightly to the left, both eyes of
the rabbit visible, whole body visible from head to feet, centered, filling about 85% of
the image height, small margin above and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, big nose, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
dark browns, mustard, cream, with brick red as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no letters, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

### 14.6 Cantante de ópera
Guardar como `ref/personajes/opera.jpeg`

**Comprueba:** la boca está cerrada (el grito lo dibuja el script) y las cejas quedan por encima de las gafas.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: an enormous, majestic opera singer lady with a gigantic chest, no neck and a
towering braided hairdo. She wears small round glasses low on her big nose, one lens
cracked by her own voice. Oversized head, about one third of the total height. Large,
clearly visible eyes above the glasses. Eyebrows and mouth area clear and unobstructed.
Clothing: imposing brick red velvet gown fully covering her, big mustard shawl, chunky
cream pearl necklace.
Expression: calm, deadpan, solemn, saving her voice, closed mouth, relaxed eyebrows, not
angry.

Framing: a single character, standing, one hand resting on her chest, the other holding
a small folded fan at chest height, three-quarter view turned slightly to the left, both
eyes visible, whole body visible from head to feet, centered, filling about 85% of the
image height, small margin above and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, big nose, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
dark browns, mustard, cream, with brick red as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no letters, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

### 14.7 Caballero
Guardar como `ref/personajes/caballero.jpeg`

**Comprueba:** el colador va levantado, como un sombrero, con la cara entera a la vista.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: a skinny, noble medieval knight whose whole armor is made of kitchenware,
with a very long face, a huge drooping mustard mustache and a big nose. A large metal
colander is worn pushed up on top of his head like a hat, never covering the forehead or
eyebrows. Oversized head, about one third of the total height. Large, clearly visible
eyes. Eyebrows and mouth clear; the mustache is parted so the mouth is visible.
Clothing: chest plate made from a big dented copper pot, saucepan lids as shoulder pads,
oven mitts as gauntlets, brown leggings, a brick red dishcloth as a cape.
Expression: calm, deadpan, heroic and dignified, closed mouth, relaxed eyebrows, not
angry.

Framing: a single character, standing, holding a wooden rolling pin upright at chest
height like a sword, three-quarter view turned slightly to the left, both eyes visible,
whole body visible from head to feet, centered, filling about 85% of the image height,
small margin above and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, big nose, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
dark browns, mustard, cream, with brick red as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no letters, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

### 14.8 Alien disfrazado de señora
Guardar como `ref/personajes/alien.jpeg`

**Comprueba:** tiene tres ojos y una ceja sobre cada uno; la peluca no las tapa.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: an alien badly disguised as an elderly lady: smooth olive-green skin, three
big eyes in a row, and a crooked grey curly wig sliding to one side of the huge bald
head, showing one small antenna. Oversized head, about one third of the total height.
Three large, clearly visible eyes, one short thick dark eyebrow above each. Eyebrows and
mouth area clear and unobstructed.
Clothing: flowered brown housecoat with large simple mustard flowers, cream pearl
necklace, brick red lipstick badly applied, a handbag.
Expression: calm, deadpan, trying very hard to look normal, closed mouth, relaxed
eyebrows, not angry.

Framing: a single character, standing, clutching the handbag at chest height with two
three-fingered hands, three-quarter view turned slightly to the left, all three eyes
visible, whole body visible from head to feet, centered, filling about 85% of the image
height, small margin above and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, big nose, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
dark browns, mustard, cream, with olive green as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no letters, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

### 14.9 Centauro al revés
Guardar como `ref/personajes/centauro.jpeg`

**Comprueba:** es una cabeza de caballo sobre un señor de dos piernas, no un centauro normal.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: a reversed centaur: a big realistic-comic brown horse head with a messy dark
mane on the body of an ordinary, chubby, middle-aged man. Two human arms and two human
legs. Not a normal centaur, no horse body. Oversized head, about one third of the total
height. Large, clearly visible eyes, both on the front of the face, with thick dark
eyebrows. Eyebrows and muzzle clear and unobstructed, no bridle.
Clothing: striped pajamas in cream and mustard with big buttons, slightly open over a
round belly, brown checked slippers.
Expression: calm, deadpan, sleepy, just out of bed, closed mouth, relaxed eyebrows, not
angry.

Framing: a single character, standing, holding a small cup of coffee at chest height
with human hands, three-quarter view turned slightly to the left, both eyes visible,
whole body visible from head to feet, centered, filling about 85% of the image height,
small margin above and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, big nose, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
dark browns, mustard, cream, with brick red on the slippers as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no letters, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

### 14.10 Medio señor
Guardar como `ref/personajes/medio_senor.jpeg`

**Comprueba:** termina limpio en el cinturón, como una figura de madera: nada de sangre ni de heridas.

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: an elegant gentleman who is only the top half of a man: he ends cleanly at
the belt with a smooth flat bottom, like a wooden toy figure separated in two, and
simply floats in the air. Absolutely no blood, no wound, nothing gory. Big nose, thin
mustache, neatly combed hair. Oversized head, about one third of the total height.
Large, clearly visible eyes. Eyebrows and mouth area clear and unobstructed.
Clothing: dark brown suit jacket, cream shirt, mustard tie, brown belt at the very
bottom edge, small bowler hat.
Expression: calm, deadpan, polite, as if nothing were missing, closed mouth, relaxed
eyebrows, not angry.

Framing: a single character, floating upright, checking a pocket watch held at chest
height, three-quarter view turned slightly to the left, both eyes visible, only the
upper half from hat to belt, the flat bottom edge fully visible, no legs, centered,
filling about 85% of the image height, small margin above and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, big nose, chunky hands.
Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy colors:
dark browns, mustard, cream, with brick red pocket handkerchief as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no letters, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

**La otra mitad (opcional):** en el mismo chat, para que haga la otra cola. Guardar como `ref/personajes/medio_senor_piernas.jpeg`.

```
Continue with the same character and exactly the same style, colors and lighting.
Now draw only his other half: the lower half of the same gentleman, standing on its own.
Dark brown suit trousers, brown belt at the very top edge, shiny brown shoes. It starts
cleanly at the belt with a smooth flat top, like a wooden toy figure separated in two.
Absolutely no blood, no wound, nothing gory. No torso, no arms, no head.
Pose: standing patiently, one foot tapping, three-quarter view turned slightly to the left.
Background: completely flat, uniform light grey (#D8D8D8), no shadow, no floor, no text.
Vertical image, 2:3 aspect ratio.
```

### 14.11 Dibujo de un niño
Guardar como `ref/personajes/dibujo.jpeg`

**Comprueba:** parece de ceras de verdad, el contorno está cerrado y tiene siete dedos en cada mano. No pasará por el filtro de cómic completo: solo recorte.

```
A drawing made by a six-year-old child with thick wax crayons, used as a character in a 2D
video game. It must really look like a clumsy, charming child's drawing: wobbly thick
strokes, uneven scribbled coloring that goes outside the lines, no perspective, no shading.

Character: a smiling stick-like man seen from the front, standing. Huge round head, two
big round eyes of different sizes with visible dot pupils, two short thick eyebrows, a
simple closed mouth, five hairs standing up. Triangle-shaped body scribbled in mustard,
brick red buttons. Stick arms raised at chest height with enormous hands: seven fingers on
each hand. Two short stick legs with big brown shoes.

Colors: dark brown outline crayon, mustard, brick red, muted blue. The inside of the head
and body is fully filled with solid cream or crayon color, with no transparent gaps, and
the outer outline is thick and completely closed.

Framing: a single character, whole body visible, centered, filling about 85% of the image
height, small margin above and below.
Background: completely flat, uniform light grey (#D8D8D8). No paper texture, no gradient,
no shadow, no sun, no house, no grass, no text, no letters, no signature, no frame.
Vertical image, 2:3 aspect ratio.
```

---

## 15. Microjuegos, tercera tanda
Las piezas de los diez microjuegos nuevos, que ahora se dibujan con formas. Como en §13: se guardan en `ref/objetos/`, un chat nuevo por
microjuego y `ref/personajes/pansin.png` adjunta, salvo que se diga otra cosa.

- **Lo que se mueve por código no se pide:** gomas, alas, patas de la baguette, chorro de Pansín, tubería, focos y humo.
- **La puerta del baño** de la nube y del paraguas es la del §13.26.
- **Las láminas** se cortan después en piezas. Si una sale mal, se repite solo esa.

**Microjuego: Ensartar**

### 15.1 Rosquillas
Guardar como `rosquillas_brocheta.jpeg`

**Comprueba:** el agujero es grande y se ve el gris a través; las alas las pone el juego.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Four big ring doughnuts, identical in shape and size,
with a very large round hole in the middle showing the plain background through it. Top
left: pink glaze. Top right: dark chocolate glaze. Bottom left: cream white glaze.
Bottom right: mustard caramel glaze. A few chunky sprinkles on each.

Framing: exactly four drawings in a 2 by 2 grid, all four seen in three-quarter view,
turned to the left, tall oval shape. Every item is whole, about the same size, and
clearly separated from the others by a wide empty gap of plain background. Nothing
overlaps, nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with pink as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no face, no other props, no text,
no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 15.2 Flotador de pato
Guardar como `flotador_pato.jpeg`

**Comprueba:** mismo pato en las dos, con el agujero a la vista.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. The same inflatable swimming ring for children with a
duck head and a small tail, bright mustard yellow with a cream stripe and a big orange
beak. Left: fully inflated, proud and silly, large round hole in the middle showing the
plain background. Right: punctured, deflated, limp and wrinkled, eyes crossed, tongue
out.

Framing: exactly two drawings side by side, both in three-quarter view, facing left.
Every item is whole, about the same size, and clearly separated from the others by a
wide empty gap of plain background. Nothing overlaps, nothing touches the edges, no grid
lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with orange as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no other props, no text, no
numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

### 15.3 Mano con la brocheta
Guardar como `mano_brocheta.jpeg`

**Comprueba:** el palo es recto y horizontal, sin nada ensartado.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: one chubby right hand
with a cream rolled-up sleeve, holding a long, thin, perfectly straight and horizontal
wooden skewer that points to the right. The skewer is empty and four times longer than
the fist.

Framing: one single object, seen from the side, the fist on the left, centered, whole
object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with brick red on the sleeve button as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no face, no other props, no text, no
numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

**Microjuego: Clasificar**

### 15.4 Cuatro bollos
Guardar como `bollos_calidad.jpeg`

**Comprueba:** los dos quemados y tostados no se confunden: uno es redondo y liso; el otro, dentado.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Four round bread buns with cartoon faces. Top left: a
perfect golden bun, smooth, smiling sweetly. Top right: a very dark toasted bun, still
round, smooth, shiny and smiling. Bottom left: a completely burnt bun, black, jagged
spiky edges, X-shaped eyes, wobbly mouth, thin smoke. Bottom right: a suspicious swollen
brick-red bun about to explode, spiral eyes, a small red siren lamp on its head.

Framing: exactly four drawings in a 2 by 2 grid, all four seen straight from the front.
Every item is whole, about the same size, and clearly separated from the others by a
wide empty gap of plain background. Nothing overlaps, nothing touches the edges, no grid
lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with brick red as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no other props, no text, no
numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 15.5 Cesto y basura
Guardar como `cesto_basura.jpeg`

**Comprueba:** la parte de delante queda lisa: la cara y la etiqueta las pone el juego.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Left: a wide open wicker bread basket with a thick
rim, empty, its front smooth. Right: a dented grey-brown metal trash can, wide open,
without lid, its front smooth.

Framing: exactly two drawings side by side, both seen straight from the front, slightly
from above so the opening is visible. Every item is whole, about the same size, and
clearly separated from the others by a wide empty gap of plain background. Nothing
overlaps, nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with mustard as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no face, no other props, no text,
no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

### 15.6 Váter con sirena
Guardar como `vater_sirena.jpeg`

**Comprueba:** la taza está abierta y con agua, y no tiene cara.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: an old toilet with the
lid open and water inside, made of warm cream porcelain, clearly darker and warmer than
the background, with a big red siren lamp on top of the cistern and a brass chain with a
wooden handle hanging on the right.

Framing: one single object, seen straight from the front, slightly from above, centered,
whole object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with brick red as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no face, no other props, no text,
no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

**Microjuego: La mula**

### 15.7 Mula: cuatro caras
Guardar como `mula_caras.jpeg`

**Comprueba:** el cuello y la cabeza ocupan lo mismo en las cuatro: el juego cambia una por otra.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Exactly the same stubborn brown mule, only head and
neck, in four expressions. Big cream muzzle, long ears, messy dark fringe, half-closed
bored eyes. Top left: mouth wide open, huge, showing big square teeth and pink tongue.
Top right: mouth closed, chewing, unimpressed. Bottom left: disgusted, green cheeks,
eyes shut tight, tongue out, spitting. Bottom right: happy and full, eyes closed, big
toothy smile with crumbs.

Framing: exactly four drawings in a 2 by 2 grid, all four in three-quarter view, facing
left, same size and same position of the neck. Every item is whole, about the same size,
and clearly separated from the others by a wide empty gap of plain background. Nothing
overlaps, nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with pink as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no other props, no text, no
numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 15.8 Croissants
Guardar como `croissants.jpeg`

**Comprueba:** el quemado se distingue por la silueta rota, no solo por el color.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Left: one plump golden croissant with bold chunky
segments. Right: the same croissant completely burnt, black, cracked, with a broken tip
and glowing ember cracks.

Framing: exactly two drawings side by side, both seen from the front, points down. Every
item is whole, about the same size, and clearly separated from the others by a wide
empty gap of plain background. Nothing overlaps, nothing touches the edges, no grid
lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with ember orange as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no face, no other props, no text,
no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

### 15.9 Tirachinas
Guardar como `tirachinas.jpeg`

**Comprueba:** sin goma: la dibuja el juego, porque se estira.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Single game item illustration for a 2D video game sprite. Object: a big Y-shaped
slingshot made from a thick tree branch, planted upright, with strips of brick-red cloth
tied around both tips. No rubber band.

Framing: one single object, seen straight from the front, centered, whole object
visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with brick red as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no face, no other props, no text,
no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

**Microjuego: Nube del baño**

### 15.10 Calzoncillo
Guardar como `calzoncillo.jpeg`

**Comprueba:** es ropa tendida, limpia y ridícula, sin nadie dentro.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. The same old-fashioned, very wide cream cotton boxer
shorts with big red hearts and a blue waistband, empty clothing item, nobody wearing it.
Left: spread open flat like a fan. Right: crumpled into a ball.

Framing: exactly two drawings side by side, both seen from the front. Every item is
whole, about the same size, and clearly separated from the others by a wide empty gap of
plain background. Nothing overlaps, nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with brick red hearts as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no face, no other props, no text,
no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

### 15.11 Nube apestosa
Guardar como `nube_bano.jpeg`

**Comprueba:** el borde es mostaza verdoso: sobre la madera, el marrón se pierde.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. The same mischievous stinky brown cloud with a
mustard-green glowing rim. Top left: big, laughing with one tooth. Top right: big,
frightened. Bottom left: small, laughing. Bottom right: small, frightened, blown to one
side.

Framing: exactly four drawings in a 2 by 2 grid, all four seen from the front. Every
item is whole, about the same size, and clearly separated from the others by a wide
empty gap of plain background. Nothing overlaps, nothing touches the edges, no grid
lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with mustard green as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no other props, no text, no
numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 15.12 Vecino de la ventana
Guardar como `vecino.jpeg`

**Comprueba:** de cintura para arriba y del mismo tamaño en las dos.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. The same nosy, middle-aged neighbour with a round
head, mustache and brick-red sweater, only from the waist up. Left: curious, looking
down with raised eyebrows. Right: about to faint, green face, crossed eyes, both hands
over his mouth.

Framing: exactly two drawings side by side, both seen from the front. Every item is
whole, about the same size, and clearly separated from the others by a wide empty gap of
plain background. Nothing overlaps, nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with brick red as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no other props, no text, no numbers, no
frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

### 15.13 Bandeja de pasteles
Guardar como `bandeja_pasteles.jpeg`

**Comprueba:** es la misma bandeja, con los pasteles en el mismo sitio.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. The same metal tray with three tall small cakes with
pink icing and a cherry. Left: perfect and delicious. Right: ruined, melted, covered in
olive green slime, with flies.

Framing: exactly two drawings side by side, both seen from the front. Every item is
whole, about the same size, and clearly separated from the others by a wide empty gap of
plain background. Nothing overlaps, nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with pink as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no face, no other props, no text,
no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

**Microjuego: Paraguas heroico**

### 15.14 Paraguas
Guardar como `paraguas.jpeg`

**Comprueba:** está en vertical y la tela es ancha; el juego lo gira.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. The same big umbrella with brick-red and cream stripes
and a wooden handle held by one chubby fist at the bottom. Left: open, pointing straight
up, wide canopy. Right: blown inside out by the wind, canopy turned upwards, bent ribs.

Framing: exactly two drawings side by side, both seen exactly from the side, handle
vertical. Every item is whole, about the same size, and clearly separated from the
others by a wide empty gap of plain background. Nothing overlaps, nothing touches the
edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with brick red as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no face, no other props, no text, no
numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

### 15.15 Tarta asustada
Guardar como `tarta_cara.jpeg`

**Comprueba:** solo cambian los ojos y la boca.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. The same two-tier cake on a cream plate, pink icing, a
cherry on top, with a big cartoon face on the lower tier. Left: terrified, huge eyes
looking up, tiny open mouth. Right: relieved and happy, eyes closed, big smile.

Framing: exactly two drawings side by side, both seen straight from the front. Every
item is whole, about the same size, and clearly separated from the others by a wide
empty gap of plain background. Nothing overlaps, nothing touches the edges, no grid
lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with pink as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no other props, no text, no
numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

**Microjuego: Inspector**

### 15.16 Inspector: cuatro poses
Guardar como `inspector.jpeg`

**Comprueba:** las cuatro se distinguen en miniatura; espaldas y frente son lo más importante.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Exactly the same tiny grumpy health inspector, a very
short dwarf in a green coat, red tie and dark blue officer cap with a plain gold badge,
with a huge, obviously fake black mustache. Top left: seen completely from behind, hands
on his back. Top right: in profile, facing right, suspicious, the fake mustache peeling
off. Bottom left: seen from the front, staring furiously with huge eyes, a whistle in
his mouth. Bottom right: from the front, sneezing with eyes shut, the mustache flying
off.

Framing: exactly four drawings in a 2 by 2 grid, all four full body, same height. Every
item is whole, about the same size, and clearly separated from the others by a wide
empty gap of plain background. Nothing overlaps, nothing touches the edges, no grid
lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with dark blue as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no other props, no text, no numbers, no
frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 15.17 Gorro y cucaracha
Guardar como `gorro_cucaracha.jpeg`

**Comprueba:** la cucaracha resulta simpática, no asquerosa.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Left: a big puffy cream chef hat, clearly darker than
the background, standing on its own like a dome. Center: a chubby, friendly cartoon
cockroach seen from above, reddish brown, big innocent eyes, six short legs. Right: a
huge fake black mustache with a bit of sticky tape.

Framing: exactly three drawings in a row, three separate items. Every item is whole,
about the same size, and clearly separated from the others by a wide empty gap of plain
background. Nothing overlaps, nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with reddish brown as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no other props, no text, no
numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

**Microjuego: Payaso vengativo**

### 15.18 Payaso: cuatro poses
Guardar como `payaso.jpeg`

**Comprueba:** da risa y no miedo; la tarta va aparte.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Exactly the same grumpy old clown, from the waist up:
white face, big red nose, orange hair on the sides, small red cone hat, purple jacket
with a ruffled collar. Top left: angry, one arm raised, open empty hand ready to throw.
Top right: arm forward, just after throwing, shouting. Bottom left: laughing out loud
with closed eyes. Bottom right: face covered with whipped cream, only the red nose and
dizzy eyes visible.

Framing: exactly four drawings in a 2 by 2 grid, all four seen from the front. Every
item is whole, about the same size, and clearly separated from the others by a wide
empty gap of plain background. Nothing overlaps, nothing touches the edges, no grid
lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with orange and purple as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no other props, no text, no numbers, no
frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 15.19 Tartas voladoras
Guardar como `tartas_payaso.jpeg`

**Comprueba:** son redondas y se ven de frente, porque el juego las gira.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Two round cream pies in metal tins. Left: white
whipped cream with a cherry in the center. Right: pink cream with an evil angry little
face.

Framing: exactly two drawings side by side, both seen exactly from above, perfectly
round. Every item is whole, about the same size, and clearly separated from the others
by a wide empty gap of plain background. Nothing overlaps, nothing touches the edges, no
grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with pink as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no other props, no text, no
numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

### 15.20 Cara del aprendiz
Guardar como `aprendiz_caras.jpeg`

**Comprueba:** es anónimo y no se parece a Pansín: sin bigote ni gorra.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Exactly the same young baker apprentice, only the
head, with a tall cream baker hat, clearly darker than the background, big ears, round
nose, no mustache, no beard. Top left: calm. Top right: terrified, huge eyes, open
mouth. Bottom left: laughing, eyes closed. Bottom right: face completely covered with
whipped cream, only the eyes visible.

Framing: exactly four drawings in a 2 by 2 grid, all four seen straight from the front,
no neck, same size. Every item is whole, about the same size, and clearly separated from
the others by a wide empty gap of plain background. Nothing overlaps, nothing touches
the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with pink cheeks as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no other props, no text, no
numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

**Microjuego: Pansín cohete**

### 15.21 Pansín volando
Guardar como `pansin_volando.jpeg` · adjunta `pansin_maestro.jpeg` en vez de `pansin.png`

**Comprueba:** va en horizontal, con el faldón cubriéndolo; el chorro lo pone el juego.

```
Draw exactly the same character as in the attached image: same face, mustache, cap,
clothes, proportions and painterly style. Only his pose and expression change.

Single game item illustration for a 2D video game sprite. Object: the man, full body,
fully dressed, flying horizontally through the air like a rocket towards the right, arms
stretched forward, legs together behind him, shirt tails and apron flapping in the wind,
cap about to fly off, cheeks pushed back by the speed, wide panicked eyes. No smoke, no
flames, no trail.

Framing: one single object, seen from the side, facing right, body horizontal, centered,
whole object visible, filling about 85% of the image, nothing touching the edges.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with mustard as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no other props, no text, no numbers, no
frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 15.22 Puerta con patas
Guardar como `puerta_patas.jpeg`

**Comprueba:** el hueco de la abierta es grande y liso: ahí entra Pansín.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Exactly the same living wooden bathroom door with its
own frame, two big eyes on top of the frame and two short legs with red shoes. Top left:
running away, scared, door wide open showing a plain dark green empty inside. Top right:
door shut tight, sly look. Bottom left: jumping high, legs tucked, door shut. Bottom
right: exhausted, panting, tongue out, door wide open showing the same empty inside.

Framing: exactly four drawings in a 2 by 2 grid, all four seen from the front. Every
item is whole, about the same size, and clearly separated from the others by a wide
empty gap of plain background. Nothing overlaps, nothing touches the edges, no grid
lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with red shoes as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no other props, no text, no numbers, no
frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

**Microjuego: Trile de váteres**

### 15.23 Váter, abierto y cerrado
Guardar como `vater_trile.jpeg`

**Comprueba:** no tiene cara, para no confundirlo con el cliente.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. The same old toilet of warm cream porcelain, clearly
darker than the background, with a wooden seat and a mustard flush button. Left: lid
closed. Center: without lid, open bowl, dark inside. Right: only the loose wooden lid,
flying.

Framing: exactly three drawings in a row, all three seen straight from the front. Every
item is whole, about the same size, and clearly separated from the others by a wide
empty gap of plain background. Nothing overlaps, nothing touches the edges, no grid
lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with mustard as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no face, no other props, no text,
no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

### 15.24 Pansín en el váter
Guardar como `pansin_trile.jpeg` · adjunta `pansin_maestro.jpeg` en vez de `pansin.png`

**Comprueba:** solo de cintura para arriba y vestido: la taza la pone el juego.

```
Draw exactly the same character as in the attached image: same face, mustache, cap,
clothes, proportions and painterly style. Only his pose and expression change.

Sprite sheet for a 2D video game. The same man twice, only from the waist up, fully
dressed. Left: pushing hard, eyes shut, red cheeks, fists clenched in front of his
chest. Right: waving hello with one hand, embarrassed smile.

Framing: exactly two drawings side by side, both seen from the front, same size. Every
item is whole, about the same size, and clearly separated from the others by a wide
empty gap of plain background. Nothing overlaps, nothing touches the edges, no grid
lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with brick red on the cheeks as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no other props, no text, no numbers, no
frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

### 15.25 Chorro marrón
Guardar como `chorro_marron.jpeg`

**Comprueba:** parece chocolate espeso: gracioso, no realista.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Left: a tall cartoon geyser of thick brown
chocolate-like liquid shooting straight up, with big round blobs. Right: a big round
splat of the same liquid with chunky drops around it.

Framing: exactly two drawings side by side, both seen from the front. Every item is
whole, about the same size, and clearly separated from the others by a wide empty gap of
plain background. Nothing overlaps, nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with mustard brown highlights as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no face, no other props, no text,
no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

**Microjuego: Baguette a la fuga**

### 15.26 Baguette: cuatro caras
Guardar como `baguette_fuga.jpeg`

**Comprueba:** sin brazos ni piernas: los mueve el juego.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Exactly the same short, chubby living baguette
standing upright, with three diagonal cuts and a cartoon face near the top, no arms, no
legs. Top left: determined, cheeky smile. Top right: scared, huge eyes. Bottom left:
dizzy, X-shaped eyes, tongue out, splattered with brown mud. Bottom right: euphoric,
eyes closed, huge smile.

Framing: exactly four drawings in a 2 by 2 grid, all four in three-quarter view, facing
right, same size. Every item is whole, about the same size, and clearly separated from
the others by a wide empty gap of plain background. Nothing overlaps, nothing touches
the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with golden crust as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no other props, no text, no
numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 15.27 Zapatilla y monociclo
Guardar como `zapatilla_monociclo.jpeg`

**Comprueba:** la rueda es redonda del todo y va separada del sillín, porque gira.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Left: one chunky brick-red sneaker. Center: one
unicycle wheel, perfectly round, black tire, thick metal spokes. Right: the unicycle
fork and seat without the wheel, brick-red saddle.

Framing: exactly three drawings in a row, all three seen exactly from the side, facing
right. Every item is whole, about the same size, and clearly separated from the others
by a wide empty gap of plain background. Nothing overlaps, nothing touches the edges, no
grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details: it must be
recognizable at a very small size. Rich, deep, warm earthy colors: dark browns, mustard,
cream, with brick red as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no table, no hands, no face, no other props, no text,
no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

## 16. Repaso final (2026-12-26)

Lo que aún se dibuja por código y se nota al lado de lo demás, visto en las capturas de todo el juego. Son 16 imágenes. **Estado (2026-12-26): de la 16.1 a la 16.13, montadas en el juego; faltan 16.14, 16.15 y 16.16.** **A** hace falta; **B** mejora mucho, pero se puede jugar sin ella. Se adjunta `ref/personajes/pansin.png` y se guardan en `ref/objetos/` (las dos paredes, en `ref/fondos/`).

| # | Imagen | Dónde sale | Prioridad |
|---|---|---|---|
| 16.1 | Ventana del dormitorio, encendida y apagada | «Anoche», menú y finales | A |
| 16.2 | Ventana del baño, encendida y apagada | «Anoche», menú y finales | A |
| 16.3 | Nube de pelea | «Anoche», a oscuras | A |
| 16.4 | Enanos porteadores, en sombra | «Anoche» y el final bueno | A |
| 16.5 | Ella en volandas, en sombra | «Anoche» y el final bueno | A |
| 16.6 | Pan con cara | ¡AFEITA! | A |
| 16.7 | Moho, navaja y brocha | ¡AFEITA! | A |
| 16.8 | Desatascador | ¡DESATASCA! | A |
| 16.9 | Tuberías y alcantarilla | ¡CONECTA! | A |
| 16.10 | Coro de espaldas | ¡REPITE! | A |
| 16.11 | Pansin pide papel | ¡DESENROLLA! | A |
| 16.12 | Pared de azulejos | Fondo de abanicar, trile, desenrollar, desatascar, conectar y afeitar | B |
| 16.13 | Pared de papel pintado | Fondo de aguantar, proteger, pilotar, foto y repetir | B |
| 16.14 | Freidora y cubo de pollo | Juego del bohemio | B |
| 16.15 | Muebles sueltos | Alimentar (valla), espantar (tabla), proteger (cañería) y tutoriales (mano) | B |
| 16.16 | Los tres que han perdido algo | ¡BUSCA! | B |

**No necesitan imagen nueva:** ¡ORDENA! y ¡FOTO! ya tienen todo. **Se quedan por código a propósito:** paneles, bocadillos, botones, barras, flechas, letras, lluvia y contadores, porque cambian de tamaño o se animan.

### 16.1 Ventana del dormitorio, encendida y apagada
Guardar como `ventana_dormitorio.jpeg`

**Comprueba:** las dos con el mismo encuadre exacto; sin marco ni gente: el marco es el de la fachada.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Two views of exactly the same bedroom, seen from the street through a wide window, one
above the other. Top: at night with a warm oil lamp on, golden glow on the wall, ochre
curtains tied at both sides, the top of a wooden headboard at the bottom. Bottom: the
same room with the lamp off, dark blue moonlight, the same curtains and headboard barely
visible. The center is empty, with low contrast, because silhouettes go on top.

Framing: two horizontal rectangles of the same size, about twice as wide as tall,
stacked with a wide light grey (#D8D8D8) band between them. No window frame, no people,
no text.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Few big bold shapes, clear
silhouette, no tiny details: it must be recognizable at a very small size. Rich, deep,
warm earthy colors: dark browns, mustard, cream.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 16.2 Ventana del baño, encendida y apagada
Guardar como `ventana_bano.jpeg`

**Comprueba:** lo mismo que la anterior.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Two views of exactly the same small old bathroom, seen from the street through a window,
one above the other. Top: at night with a warm bulb on, golden glow on cream wall tiles,
short ochre curtains at both sides, a hanging toilet paper roll at one side. Bottom: the
same bathroom with the light off, dark blue moonlight, everything barely visible. The
center is empty, with low contrast, because a silhouette goes on top.

Framing: two horizontal rectangles of the same size, about 1.6 times as wide as tall,
stacked with a wide light grey (#D8D8D8) band between them. No window frame, no people,
no text.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Few big bold shapes, clear
silhouette, no tiny details: it must be recognizable at a very small size. Rich, deep,
warm earthy colors: dark browns, mustard, cream.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 16.3 Nube de pelea
Guardar como `nube_pelea.jpeg`

**Comprueba:** tres nubes distintas, para animarla; sin caras.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Three animation frames of a classic cartoon fight
cloud: a big rolling ball of cream dust with fists, one slipper, a pillow and yellow
stars sticking out in different places in each frame. No faces, no blood, funny.

Framing: exactly three drawings in a row, same size. Every item is whole and clearly
separated from the others by a wide empty gap of plain background. Nothing overlaps,
nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Few big bold shapes, clear
silhouette, no tiny details: it must be recognizable at a very small size. Rich, deep,
warm earthy colors: dark browns, mustard, cream.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no other props, no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

### 16.4 Enanos porteadores, en sombra
Guardar como `enanos_sombra.jpeg`

**Comprueba:** dos pasos distintos y los brazos arriba, sin nada encima.

```
Use the attached image only as a reference for the chunky, exaggerated proportions. Draw
only what is described below.

Sprite sheet for a 2D video game. Three tiny men with huge round heads, seen from the
side walking to the left. Every figure is a solid, completely black flat silhouette seen
against the light: no volume, no inner lines, no clothes detail. Only their round white
eyes and gritted white teeth are visible. Left and center: two walking steps of the same
one, both arms up carrying something heavy that is not drawn. Right: only a head peeking
up from below, wide eyes.

Framing: exactly three drawings in a row, same size. Every item is whole and clearly
separated from the others by a wide empty gap of plain background. Nothing overlaps,
nothing touches the edges, no grid lines, no labels.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no other props, no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

### 16.5 Ella en volandas, en sombra
Guardar como `amada_volandas_sombra.jpeg`

**Comprueba:** entera, con el brazo ya unido: ahora se le nota pegado.

```
Use the attached image only as a reference for the chunky, exaggerated proportions. Draw
only what is described below.

Side view of a large, round, strong woman with curly hair in a bun and a long nightgown,
lying on her back in the air as if carried by others, one arm waving up, one bare foot.
Solid, completely black flat silhouette, except one closed happy eye and an open
laughing mouth in cream. The carriers are not drawn. Funny, fully dressed.

Framing: a single figure, whole, head to the left, filling about 85% of the image width.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no other props, no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

### 16.6 Pan con cara
Guardar como `pan_afeitar.jpeg`

**Comprueba:** el mismo pan y la cara en el mismo sitio en los cuatro; mejillas lisas.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Exactly the same big round loaf of bread with a
cartoon face, wide smooth cheeks and chin with nothing on them. Top left: nervous,
looking sideways. Top right: ticklish, laughing with eyes shut. Bottom left: hurt,
screaming. Bottom right: proud and handsome, winking.

Framing: exactly four drawings in a 2 by 2 grid, all seen from the front, same size.
Every item is whole and clearly separated from the others by a wide empty gap of plain
background. Nothing overlaps, nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Few big bold shapes, clear
silhouette, no tiny details: it must be recognizable at a very small size. Rich, deep,
warm earthy colors: dark browns, mustard, cream.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no other props, no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 16.7 Moho, navaja y brocha
Guardar como `afeitar_piezas.jpeg`

**Comprueba:** la navaja, abierta y con el filo a la izquierda.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Top left: a round fluffy tuft of green mold. Top
right: another tuft of green mold, different shape. Bottom left: an open old barber
razor, blade pointing left, wooden handle. Bottom right: a blob of white shaving foam.

Framing: exactly four drawings in a 2 by 2 grid, same size. Every item is whole and
clearly separated from the others by a wide empty gap of plain background. Nothing
overlaps, nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Few big bold shapes, clear
silhouette, no tiny details: it must be recognizable at a very small size. Rich, deep,
warm earthy colors: dark browns, mustard, cream.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no other props, no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 16.8 Desatascador
Guardar como `desatascador.jpeg`

**Comprueba:** vertical del todo y con el mango igual de largo en los dos.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Exactly the same toilet plunger, perfectly vertical,
long wooden handle, brick-red rubber cup at the bottom. Left: rubber cup relaxed. Right:
rubber cup squashed flat and wide, as if pressed down.

Framing: exactly two drawings side by side, same size. Every item is whole and clearly
separated from the others by a wide empty gap of plain background. Nothing overlaps,
nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Few big bold shapes, clear
silhouette, no tiny details: it must be recognizable at a very small size. Rich, deep,
warm earthy colors: dark browns, mustard, cream.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no other props, no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 16.9 Tuberías y alcantarilla
Guardar como `tuberias.jpeg`

**Comprueba:** el codo une justo abajo y derecha; las bocas, del mismo grosor en las dos.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game, seen exactly from the front. Top left: a straight
horizontal copper pipe with a thick ring at each end. Top right: a 90 degree copper pipe
elbow, same thickness, opening at the bottom and at the right, a ring at each end.
Bottom left: a round iron sewer grate. Bottom right: a splash of brown mud.

Framing: exactly four drawings in a 2 by 2 grid, same size. Every item is whole and
clearly separated from the others by a wide empty gap of plain background. Nothing
overlaps, nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Few big bold shapes, clear
silhouette, no tiny details: it must be recognizable at a very small size. Rich, deep,
warm earthy colors: dark browns, mustard, cream.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no other props, no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

### 16.10 Coro de espaldas
Guardar como `coro_espaldas.jpeg`

**Comprueba:** todos con el calzoncillo puesto.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game. Four chubby adult male choir singers seen from behind,
from head to feet, bending slightly forward, wearing a white shirt and big baggy
old-fashioned boxer shorts that fully cover them. Shorts, from left to right: red, blue,
mustard, green. Different hair in each one. Silly and innocent, nothing revealing.

Framing: exactly four drawings in a row, same size. Every item is whole and clearly
separated from the others by a wide empty gap of plain background. Nothing overlaps,
nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Few big bold shapes, clear
silhouette, no tiny details: it must be recognizable at a very small size. Rich, deep,
warm earthy colors: dark browns, mustard, cream.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no other props, no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
16:9 aspect ratio.
```

### 16.11 Pansin pide papel
Guardar como `pansin_pide_papel.jpeg`

**Comprueba:** pelo rizado, y tapado por la camisa y los pantalones.

```
Use the attached image as the character reference: draw exactly the same man, same face,
same big black mustache, same thick curly black hair all over his head, flat cap,
mustard checked shirt and brown vest. Do not copy its sepia tint, background or
cropping.

The man sits on a white toilet, side view facing left, trousers around his ankles, long
shirt covering his lap and thighs completely. Left: shouting desperately, one arm
stretched out asking for paper. Right: blissful, eyes closed, hugging a big roll of
toilet paper.

Framing: exactly two drawings side by side, same size. Every item is whole and clearly
separated from the others by a wide empty gap of plain background. Nothing overlaps,
nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Few big bold shapes, clear
silhouette, no tiny details: it must be recognizable at a very small size. Rich, deep,
warm earthy colors: dark browns, mustard, cream.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no other props, no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

### 16.12 Pared de azulejos
Guardar como `pared_azulejos.jpeg`

**Comprueba:** clara y sin nada en el centro: el juego la tiñe de cada color.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Background for a 2D video game: an old bathroom wall of plain cream-white square tiles,
a few chipped, with a simple dark wooden skirting board and a narrow strip of floor at
the very bottom. Empty, low contrast, very few details, because characters go on top.
Seen exactly from the front, flat, no perspective, no objects, no people, no text.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Few big bold shapes, clear
silhouette, no tiny details: it must be recognizable at a very small size. Rich, deep,
warm earthy colors: dark browns, mustard, cream.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
16:9 aspect ratio.
```

### 16.13 Pared de papel pintado
Guardar como `pared_papel_pintado.jpeg`

**Comprueba:** lo mismo que la anterior.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Background for a 2D video game: an old corridor wall with cream wallpaper with wide
faint vertical stripes, slightly worn, with a simple dark wooden skirting board and a
narrow strip of wooden floor at the very bottom. Empty, low contrast, very few details,
because characters go on top. Seen exactly from the front, flat, no perspective, no
objects, no people, no text.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Few big bold shapes, clear
silhouette, no tiny details: it must be recognizable at a very small size. Rich, deep,
warm earthy colors: dark browns, mustard, cream.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
16:9 aspect ratio.
```

### 16.14 Freidora y cubo de pollo
Guardar como `bohemio_freidora_cubo.jpeg`

**Comprueba:** el cubo, vacío y sin letras.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game, seen from the front. Left: a small old camping stove
with a black pan full of bubbling golden oil. Center: a big empty cardboard bucket for
fried chicken with vertical red and cream stripes, no logo, no letters. Right: a golden
ball of fried chicken with a crunchy crust.

Framing: exactly three drawings in a row, same size. Every item is whole and clearly
separated from the others by a wide empty gap of plain background. Nothing overlaps,
nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Few big bold shapes, clear
silhouette, no tiny details: it must be recognizable at a very small size. Rich, deep,
warm earthy colors: dark browns, mustard, cream.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no other props, no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```

### 16.15 Muebles sueltos
Guardar como `piezas_varias.jpeg`

**Comprueba:** la valla y la tabla, de frente.

```
Use the attached image only as a style reference: painterly rendering, soft volume, side
lighting, chunky proportions and warm colors. Draw only what is described below. Do not
copy its character, face, clothes, sepia tint, background or cropping.

Sprite sheet for a 2D video game, seen exactly from the front. Top left: a short wooden
stable fence. Top right: a long horizontal wooden shelf board. Bottom left: a grey iron
pipe end pointing down. Bottom right: a white cartoon glove with the index finger
pointing up.

Framing: exactly four drawings in a 2 by 2 grid, same size. Every item is whole and
clearly separated from the others by a wide empty gap of plain background. Nothing
overlaps, nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Few big bold shapes, clear
silhouette, no tiny details: it must be recognizable at a very small size. Rich, deep,
warm earthy colors: dark browns, mustard, cream.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. Everything floats on the plain background, absolutely no shadow
under it. No gradient, no texture, no other props, no text, no numbers, no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Square image, 1:1
aspect ratio.
```

---

## Retoques en el mismo chat

**Quitar el ceño fruncido**
```
Same image, same character, same pose, same framing and same background. Change only
the eyebrows: relaxed and slightly raised, not angry.
```

**Subir un objeto que tapa el mostrador**
```
Same image, same character, same framing and same background. Raise the [OBJECT] to
chest height, keeping it away from the face.
```

**Simplificar un objeto que no se reconoce en pequeño**
```
Same image, same object, same framing and same background. Use fewer and bigger shapes,
a clearer silhouette and no small details.
```

**Apagar un fondo que compite con los personajes**
```
Same image, same composition. Lower the contrast and the color saturation, and remove
the small details.
```

**Quitar la sombra del suelo**
```
Same image. Remove the shadow under the feet and make the background a completely flat,
uniform light grey (#D8D8D8).
```

### 16.16 Los tres que han perdido algo
Guardar como `buscar_despistados.jpeg` · adjunta los originales de la abuela, la monja y el luchador en vez de `pansin.png`

**Comprueba:** la abuela sin gafas ni dientes, la monja sin rosario y el luchador sin máscara: los clientes de la tienda no valen porque llevan puesto justo lo que han perdido.

```
Draw exactly the same three characters as in the attached images: same faces, clothes,
proportions and painterly style. Only what is described below changes.

Sprite sheet for a 2D video game, three busts from the chest up. Left: the old lady
without her glasses, squinting, her toothless mouth sunken in. Center: the muscular nun
without any necklace or cross, worried, looking around. Right: the wrestler without his
mask, bald, covering his face with both hands in shame, peeking between his fingers.

Framing: exactly three drawings in a row, all seen from the front, same size. Every item
is whole and clearly separated from the others by a wide empty gap of plain background.
Nothing overlaps, nothing touches the edges, no grid lines, no labels.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Chunky, slightly exaggerated
proportions. Few big bold shapes, clear silhouette, no tiny details.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8), clearly different from every
color of the drawing. No shadow under it, no gradient, no texture, no text, no numbers,
no frame.

Neutral white balance: no sepia tint, no film grain, no paper texture. Horizontal image,
3:2 aspect ratio.
```
