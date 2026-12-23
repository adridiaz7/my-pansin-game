# Prompts de imágenes — Pansín

> Listos para copiar y pegar. Las reglas y sus porqués están en `docs/GUIA-ARTE.md` §4.3.
> Contiene personajes (§1–7), objetos (§8), fondos (§9), microjuegos (§10), intro (§11) y jefes (§12). Se amplía según se añaden cosas al juego.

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
