# Prompts de imágenes — Modo infinito

> Todos los prompts de este modo, tal como se enviaron. Las reglas generales (cómo usarlos, plantilla, aprovechar el límite de Gemini) están en `docs/PROMPTS.md`, y sus porqués, en `docs/GUIA-ARTE.md` §4.3. El diseño, en `docs/INFINITO.md`.

## Índice

| Nº | Imagen | Archivo | Estado |
|---|---|---|---|
| 1.1 | El rival, pose base | `rival.jpeg` | Hecha |
| 1.2 | El rival, con la caja | `rival_caja.jpeg` | Hecha |
| 1.3 | El rival, riendo | `rival_rie.jpeg` | Hecha |
| 1.4 | El rival, colgado | `rival_colgado.jpeg` | Hecha |
| 1.5 | El rival, primer plano | `rival_cara.jpeg` | Hecha |
| 2.1 | Pansin, cara de gula | `pansin_gula.jpeg` | Hecha |
| 2.2 | Pansin, comiendo | `pansin_come.jpeg` | Hecha |
| 2.3 | Pansin, hinchado y verde | `pansin_hinchado.jpeg` | Hecha |
| 3.1 | Caja, tapa y dos pasteles | `intro_caja_pasteles.jpeg` | Hecha |
| 4.1 | La calle, vacía | `intro_calle.jpeg` | Hecha |
| 4.2 | La tienda «Pan Perfecto» | `intro_pan_perfecto.jpeg` | Hecha |
| 4.3 | La calle, con el agujero | `intro_calle_agujero.jpeg` | Hecha |
| 4.4 | El laboratorio | `intro_laboratorio.jpeg` | Hecha |
| 4.5 | La otra dimensión | `intro_dimension.jpeg` | Hecha |
| 5.1 | Pansin, barriga en primer plano | `intro_barriga.jpeg` | Hecha |
| 5.2 | Pansin, cara verde a toda pantalla | `pansin_ojos_verde.jpeg` | Hecha |
| 5.3 | El rival, una pierna | `rival_pierna.jpeg` | Hecha |
| 5.4 | Nueve objetos | `intro_objetos_2.jpeg` | Hecha |
| 5.5 | La explosión | `intro_explosion.jpeg` | Hecha |
| 5.6 | El vórtice | `intro_vortice.jpeg` | Hecha |
| 5.7 | El túnel | `intro_tunel.jpeg` | Hecha |
| 5.8 | La Tierra | `intro_tierra.jpeg` | Hecha |
| 5.9 | Trozos de otros mundos y la grieta | `intro_mundos.jpeg` | Hecha |
| 5.10 | El escaparate, desde dentro | `intro_escaparate.jpeg` | Hecha |
| 5.11 | La taza que tiembla | `intro_taza.jpeg` | Hecha |
| 5.12 | Eloise, aplaudiendo | `amada_aplaude.jpeg` | Hecha |
| 6.1 | El abrazo, tres poses | `abrazo_poses.jpeg` | Hecha |
| 6.2 | El abrazo de cerca, flojo | `abrazo_cerca_1.jpeg` | Hecha |
| 6.3 | El abrazo de cerca, apretando | `abrazo_cerca_2.jpeg` | Hecha |
| 7.1 | Cartas de Calma, tres emblemas | `cartas_calma.jpeg` | Hecha |
| 7.2 | Cartas de Dinero, tres emblemas | `cartas_dinero.jpeg` | Hecha |
| 7.3 | Cartas de Chapuza, tres emblemas | `cartas_chapuza.jpeg` | Hecha |
| 7.4 | El cruasán con ojo, para el reverso | `cartas_reverso.jpeg` | Hecha |
| 7.5 | La mano, alienígena | `cartas_mano.jpeg` | Hecha |
| 7.6 | Las dos pegatinas del precio | `cartas_pegatinas.jpeg` | Hecha |
| 7.7 | La bolsa, sin teñir | `cartas_bolsa.jpeg` | Hecha |
| 8.1 | La medalla del Señor Oscuro | `medalla_fuerza.jpeg` | Hecha |

Con estas veintiséis, la intro está completa, sin nada dibujado por código salvo luces y efectos. Todas son del 2026-12-31.

---

## 1. Intro: el rival

El panadero de enfrente. Las cinco salieron del mismo chat («Baker Sprite Prompt», 2026-12-31): así conserva la cara y la ropa. Se guardan en `ref/personajes/`.

### 1.1 Pose base
Guardar como `rival.jpeg` · chat nuevo, con `ref/personajes/pansin.png` adjunta. Fueron dos pasos.

**Primer paso.** Salió bien de ropa y estilo, pero con cara de buenazo resignado:

```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: a rival baker in his early thirties who looks closer to forty. Tall and thin,
with little muscle and slightly hunched shoulders, not exaggerated. Pale skin. Round
face. Very exaggerated feature: black hair with a deeply receding hairline that reaches
the middle of the top of his head, leaving a huge, bare, slightly shiny forehead. Sparse,
patchy, unkempt stubble of several days, no mustache. Brown eyes. Slim hands with long
thin fingers. Forearms with a little dark hair, subtle. Oversized head, about one third
of the total height. Large, clearly visible eyes. Eyebrows and mouth area clear and
unobstructed.
Clothing: old-fashioned early 1900s baker's clothes: a slate blue-grey waistcoat with
simple buttons over a collarless off-white shirt with sleeves rolled up to the elbows,
matching slate blue-grey trousers, a short cream apron tied at the waist, worn black
leather shoes. No hat.
Expression: very subtle. A faint, crooked, sarcastic half-smile with closed lips and
steady, amused eyes, one eyebrow barely raised. He looks as if he has just told a very
dark joke and is silently waiting for your reaction. Slightly unsettling, never a
cartoon villain grin.

Framing: a single character, standing, both arms relaxed and hanging slightly away from
the body, long fingers visible. Exactly two hands, each with four fingers and one thumb.
Three-quarter view turned slightly to the left, both eyes visible, whole body visible
from head to shoes, centered, filling about 85% of the image height, small margin above
and below, nothing cropped. No patches of background enclosed between arms and body.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat cel
shading: shapes are separated by light and shadow. Large head, bold simple shapes, clear
silhouette, no tiny details. Rich, deep colors: slate blue-grey, dark browns and cream.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

**Segundo paso, la corrección.** Es la que vale:

```
Same character, same clothes, same style, lighting, framing, size and plain light grey
background. Change only the head and posture. Rounder, wider face with fuller cheeks. The
hairline recedes much further: the front half of the top of his head is completely bald,
with black hair only on the back half and the sides. Paler skin. Sparse, patchy, uneven
stubble. Slightly hunched shoulders, head leaning a little forward.
Expression: remove the sad, worried eyebrows. Eyebrows low and straight, one raised slightly
higher. Half-lidded eyes looking straight at the viewer with quiet, mischievous
amusement. A clearly visible, wide crooked smirk, pulled up high on one side of the mouth,
lips closed, with a deep crease in that cheek. He has just told a very dark joke and is
enjoying your uncomfortable silence. Sarcastic and slightly unsettling, not sad, not
kind, not a cartoon villain. No text.
```

### 1.2 Con la caja
Guardar como `rival_caja.jpeg` · mismo chat · para cruzar la calle y para la visita

```
Same character, same face, same clothes, same style, lighting, size and plain light grey
background, whole body visible, no text. Change only the pose and expression: walking
towards the viewer, one foot forward, carrying a closed kraft-brown gift box with a wide
dark red ribbon in both hands at waist height. Same crooked smirk, falsely polite. Exactly
two hands. Nothing cropped, no shadow under the feet.
```

### 1.3 Riendo
Guardar como `rival_rie.jpeg` · mismo chat · en la puerta de su tienda

```
Same character, same face, same clothes, same style, lighting, size and plain light grey
background, whole body visible, no text, no gift box. Change only the pose and expression:
standing, laughing out loud, head tilted back a little, mouth wide open, eyes squeezed
shut, one hand on his stomach, the other arm bent at his side. Mocking, sarcastic
laughter. Exactly two hands. Nothing cropped, no shadow under the feet.
```

### 1.4 Colgado
Guardar como `rival_colgado.jpeg` · mismo chat · agarrado a la farola mientras se lo traga el vórtice. La farola se pone por código.

```
Same character, same clothes, same style, lighting and plain light grey background, whole
body visible, no text, no gift box. Change only the pose and expression: hanging in the
air by both hands, arms stretched straight up above his head, fists closed one above the
other as if gripping a thin vertical pole that is not drawn, body and legs trailing
loosely downwards, apron fluttering. Comic panic: eyes huge and round, eyebrows raised
high, mouth open. Exactly two hands. Smaller in the frame so that fists and shoes are both
fully visible, nothing cropped, no pole, no shadow.
```

### 1.5 Primer plano
Guardar como `rival_cara.jpeg` · mismo chat · para la receta. Con luz neutra: el resplandor verde se pone por código, y así vale para más escenas.

```
Same character as in the calm standing image, same face, same clothes, same style and plain
light grey background, no text. New framing: close-up of the head and shoulders only,
filling most of the image, facing the viewer, the whole head visible with a small margin
above it, the shoulders cut by the bottom edge. Chin slightly lowered, looking at the
viewer from under his eyebrows. The crooked smirk is wider and more sinister, lips closed,
one eyebrow raised. Neutral light, no colored light. No hands.
```

---

## 2. Intro: Pansin

Las tres, del mismo chat («Character Cutscene Illustration»). Se guardan en `ref/personajes/`.

### 2.1 Cara de gula
Guardar como `pansin_gula.jpeg` · chat nuevo, con `ref/personajes/pansin_maestro.jpeg` adjunta · al ver los dulces. El reflejo de los pasteles en los ojos se pone por código.

```
Draw exactly the same character as in the attached image: same head, same big nose, same
curly black mustache, same flat cap, same curly hair, same yellow checked shirt and brown
vest. Same drawing style, same colors and same proportions. Only the framing, pose and
expression change.
Character illustration for a 2D video game cutscene.
Framing: close-up from the chest up, filling most of the image, facing the viewer in a
slight three-quarter view, the whole cap visible with a small margin above it, the chest
cut by the bottom edge.
Pose: both chubby hands raised at chest height with the fingers spread, trembling with
desire, not covering the face. Exactly two hands, each with four fingers and one thumb.
Expression: absolute amazement and gluttony, as if seeing the most delicious cake in the
world: eyes enormous, perfectly round and shining, looking slightly downwards, eyebrows
raised very high, mouth open in a big drooling smile under the mustache, tongue slightly
out. Eyes and mouth clear and unobstructed. No food in the image.
Lighting: soft warm light from the left, the right side falling into deep warm shadow.
Background: completely flat, uniform light grey (#D8D8D8). No gradient, no texture, no
other props, no text, no frame. Neutral white balance: no sepia tint, no film grain, no
paper texture.
Vertical image, 3:4 aspect ratio.
```

### 2.2 Comiendo
Guardar como `pansin_come.jpeg` · mismo chat

```
Same character, same clothes, same style, lighting, framing, size and plain light grey
background, no text. Change only the pose and expression: he is devouring cakes. Both
cheeks enormously puffed out and full of food, mouth closed and chewing under the
mustache, eyes half closed in pure bliss, eyebrows raised. Bright toxic-green cream
smeared around his mouth, on the tip of his nose and on his mustache, a few brown cake
crumbs on his shirt. Both chubby hands close to his chest, fingers dirty with green cream,
holding nothing. Exactly two hands. Nothing covering the face.
```

### 2.3 Hinchado y verde
Guardar como `pansin_hinchado.jpeg` · mismo chat · justo antes del pedo. La barriga sale menos exagerada de lo pedido: se termina de inflar por código.

```
Same character, same clothes, same drawing style and plain light grey background, no text.
New framing: full body, whole body visible from cap to shoes, centered, small margin
around, nothing cropped, no shadow under the feet.
He is about to explode: his belly has swollen into a gigantic, perfectly round balloon,
three times wider than normal, the brown vest stretched to the limit with every button
about to pop and the checked shirt showing through the gaps. Both chubby hands on the
sides of the huge belly, trying to hold it, legs short and trembling, knees together, feet
pointing inwards. His skin, face and hands included, has turned bright radioactive green.
Clean face, no cream.
Expression: eyes wide open with tiny pupils, eyebrows raised, lips pressed tightly
together under the mustache, cheeks puffed, big drops of sweat. Exactly two hands. Comic
and absurd, not gross.
Vertical image, 3:4 aspect ratio.
```

---

## 3. Intro: objetos

### 3.1 Caja, tapa y dos pasteles
Guardar en `ref/objetos/` como `intro_caja_pasteles.jpeg` · en el chat del rival (§1), para que la caja sea la misma que lleva él. El resplandor se pone por código.

```
New image, without the man. Use the same drawing style and the same gift box he was
carrying: same kraft-brown cardboard, same dark red ribbon.
Sprite sheet of game props for a 2D video game: exactly four separate objects in a 2x2
grid, each one alone in its quarter, centered, with wide empty space between them, not
touching each other or the edges.
Top left: the same gift box, open, without its lid, seen from the front and slightly from
above, completely empty inside, with the red ribbon band down the front.
Top right: only the lid of that box, with the red bow on top, same size and same angle.
Bottom left: a radioactive cupcake: brown paper cup, big swirl of bright toxic-green cream
with a few darker green bubbles and a yellow cherry on top. No face.
Bottom right: exactly the same cupcake, same size and same angle, but alive: two angry
evil eyes with red irises open in the cream, frowning, no mouth.
Soft, rounded, sculpted volumes, bold simple shapes, no tiny details. Soft warm light from
the left.
Background: completely flat, uniform light grey (#D8D8D8). No shadows on the ground, no
glow around the objects, no gradient, no texture, no text, no frame, no grid lines.
Square image, 1:1 aspect ratio.
```

---

## 4. Intro: fondos

Se guardan en `ref/fondos/`. Las tres calles y la dimensión son del mismo chat («Empty Bakery Cutscene»): comparten encuadre, y la casa se puede arrancar entera. Los rótulos van en blanco: los nombres se escriben por código.

### 4.1 La calle, vacía
Guardar como `intro_calle.jpeg` · chat nuevo, con `ref/fondos/final_fallido.jpeg` adjunta

```
Same street, same bakery, same drawing style and same warm and blue night colors as in the
attached image, but completely empty: no man, no bread in anyone's arms, no pigeon, no
toilet paper, no animals, no people. No rain, dry ground.
Background for a 2D video game cutscene. Framing: wide establishing shot, straight frontal
view at eye level. The bakery is one single detached small house in the exact center of
the image, seen completely from the ground to the chimney: timber frame, stone base,
reddish tiled roof, one wooden door in the middle with a warm lit window in it, one big
glowing shop window full of bread on each side of the door, and one blank wooden sign
board above the door, with no letters.
Clear gaps of night sky and cobbled street between the bakery and the neighbouring houses
on the left and on the right, so nothing overlaps the bakery. One old street lamp on each
side of the street, lit, not overlapping the bakery. Wide empty cobbled street in the
foreground, taking the lower quarter of the image. Medieval village houses in the distance
in blue shadow, a few warm windows.
No text anywhere, no frame, no characters. Horizontal image, 16:9 aspect ratio.
```

### 4.2 La tienda «Pan Perfecto»
Guardar como `intro_pan_perfecto.jpeg` · mismo chat

```
Same drawing style, same night, same framing, same size, same street lamps and same
cobbled street, but this is the opposite side of the street: a rival bakery that nobody
visits. Replace the house in the center with a different one of the same size and in the
same position: tall, narrow and too perfect, cold slate blue-grey painted wood, dark slate
roof, one closed dark door in the middle, two big dark shop windows, one on each side of
the door, unlit and almost empty, with a few sad loaves on neat shelves and cobwebs in the
corners. One blank dark blue sign board above the door, with no letters.
Colder and gloomier light than before: the lamps give weak bluish light. Different
neighbouring houses in the background, dark. No people, no animals, no text anywhere, no
frame. Horizontal image, 16:9 aspect ratio.
```

### 4.3 La calle, con el agujero
Guardar como `intro_calle_agujero.jpeg` · mismo chat · cuando el vórtice ya se ha llevado la casa

```
Go back to the first image, the warm bakery street. Exactly the same street, same framing,
same neighbouring houses, same two lit street lamps, same sky and same cobbles, but the
central bakery house has been completely ripped out of the ground and is gone. In its
place there is only a wide dark rectangular hole of torn earth, with broken foundation
stones, snapped pipes and splintered wooden beams around the edge, and a few loose
cobbles. Behind the hole, the night sky and the distant village houses that the bakery was
hiding are now visible. No house in the center, no people, no text, no frame. Horizontal
image, 16:9 aspect ratio.
```

### 4.4 El laboratorio
Guardar como `intro_laboratorio.jpeg` · chat nuevo, con `ref/fondos/intro_tienda.jpeg` adjunta · los rayos y la penumbra se ponen por código

```
Use the attached image only as a style reference: same painterly storybook rendering, same
old village building with timber beams and plaster walls. Draw a different room.
Background for a 2D video game cutscene: the secret back room of an evil baker, half
bakery kitchen and half mad scientist laboratory, at night. Framing: wide shot, straight
frontal view at eye level. In the center of the back wall, one big arched window with dark
panes showing only a dark stormy night sky. On both sides of the window, shelves crowded
with flour sacks, bread tins, dusty jars and old books. In the foreground, a long heavy
wooden table across the whole width of the image, taking the lower quarter; on its left
and right ends stand big glass flasks, bottles and copper pipes with bubbling liquids in
toxic green, purple and amber. The middle of the table is completely empty. The space in
front of the window is empty too. An old iron oven with a faint green glow inside on the
right.
Lighting: dark and gloomy, cold blue moonlight from the window, green glow from the
flasks. Bold simple shapes, no tiny details. No people, no animals, no text, no letters on
the jars, no symbols, no frame. Horizontal image, 16:9 aspect ratio.
```

### 4.5 La otra dimensión
Guardar como `intro_dimension.jpeg` · en el chat de la calle, para que la ciudad del revés sea su pueblo

```
New background in the same drawing style: another dimension, impossible and dreamlike,
clearly not normal outer space. Deep indigo, violet and electric blue sky with big glowing
teal and pink nebula swirls and small stars.
Across the whole top of the image, the same medieval village street hangs upside down from
above like a ceiling: the same timber-framed houses, red roofs and lit lamps, all
inverted, pointing downwards, tinted violet. In the rest of the sky, a few small floating
islands of rock with broken cobbled street on top, one of them with a crooked staircase
that leads nowhere, another with a lonely street lamp growing sideways. In the distance,
one big planet that looks like a round crusty loaf of bread with a ring around it, and a
small one that looks like a glazed doughnut. The center of the image is empty open sky,
with nothing in it.
Bold simple shapes, no tiny details. No people, no animals, no spaceships, no text, no
frame. Horizontal image, 16:9 aspect ratio.
```

---

## 5. Intro: lo que antes iba por código

La segunda tanda. Sustituye a los monigotes del montaje: todo lo que se ve es un dibujo.

### 5.1 Barriga en primer plano
Guardar como `ref/fondos/intro_barriga.jpeg` · chat de Pansin (§2) · el botón grande es una pieza suelta (§5.4) y sale disparado

```
New image, same character and same drawing style, but an extreme close-up of only his
swollen belly, filling the whole image from edge to edge, no background visible, no face,
no hands. The brown vest is stretched to the limit over the huge round belly, seen from
the front: tense folds and wrinkles radiating from the center, and a vertical opening in
the middle of the vest, wider at the center, showing the yellow checked shirt underneath.
In the exact center, where the biggest button should be, there is no button: only a small
worn round mark in the cloth and four short snapped threads sticking out. One smaller
brown button above it and another one below it, still holding, near the top and bottom
edges. Strong round volume, warm light from the left, deep shadow on the right. Bold
simple shapes. No text, no frame. Horizontal image, 16:9 aspect ratio.
```

### 5.2 Cara verde a toda pantalla
Guardar como `ref/personajes/pansin_ojos_verde.jpeg` · chat de Pansin · justo antes del pedo

```
New image, same character and same drawing style: a dramatic cinematic extreme close-up of
his face only, filling the whole image from edge to edge, cropped just above the eyebrows
by the brim of the flat cap and just below the mustache. His skin is bright radioactive
green. Frontal view. Expression: the calm right before the explosion: eyes wide open
staring straight at the viewer, tiny pupils, eyebrows raised in a worried arch, cheeks
puffed, lips pressed tightly together under the big curly black mustache, dark curly hair
at the sides, many shiny drops of sweat on the forehead and cheeks. Strong green light
from below, dark shadows around the edges. Bold clean shapes, high detail in the eyes. No
hands, no background visible, no text, no frame. Horizontal image, 16:9 aspect ratio.
```

### 5.3 Una pierna del rival
Guardar como `ref/personajes/rival_pierna.jpeg` · chat del rival (§1) · se usa dos veces, y salió mirando a la izquierda, que es hacia donde anda

```
New image, same drawing style. Only one of the man's legs, as a separate game sprite: one
single leg from mid-thigh to shoe, seen from the side, the shoe pointing to the right,
straight vertical leg. Same slate blue-grey trousers with a few soft folds and a simple
cuff, same worn black leather lace-up shoe, polished and slightly shiny, big and sinister,
seen in detail. The trouser is cut off flat by the top edge of the image. The sole is flat
and horizontal. Nothing else in the image: no other leg, no body, no floor, no shadow.
Soft warm light from the left. Background: completely flat, uniform light grey (#D8D8D8).
No gradient, no texture, no text, no frame. Vertical image, 2:3 aspect ratio.
```

### 5.4 Nueve objetos
Guardar como `ref/objetos/intro_objetos_2.jpeg` · chat del rival · delantal, periódico, gotero, gota, campana, pecera, botón, bidón y trozo de calle

```
New image, same drawing style. Sprite sheet of game props for a 2D video game: exactly
nine separate objects in a 3x3 grid, each one alone in its cell, centered, with wide empty
space between them, not touching each other or the edges. Row 1: (1) the man's short cream
apron alone, empty, floating and fluttering in the air with its two waist strings
trailing; (2) a front page of an old newspaper, slightly crumpled, with a blank white
space for the headline, an empty grey rectangle for the photo, and wavy grey lines instead
of text; (3) a big glass laboratory dropper with a black rubber bulb on top, held
vertically, full of bright toxic-green liquid. Row 2: (4) one single drop of glowing
toxic-green liquid; (5) an old brass shop bell hanging from a curved black iron bracket;
(6) a round glass astronaut fishbowl helmet, empty and transparent, with a white metal
collar and a small antenna with a yellow ball. Row 3: (7) one big round brown four-hole
button with a cross of cream thread, seen from the front; (8) a rusty yellow metal barrel
with a black radiation trefoil symbol and green slime dripping over the edge; (9) a broken
chunk of cobbled street with earth underneath. Soft, rounded, sculpted volumes, bold
simple shapes, no tiny details. Soft warm light from the left. Background: completely
flat, uniform light grey (#D8D8D8). No shadows on the ground, no glow, no gradient, no
texture, no text, no letters, no frame, no grid lines. Square image, 1:1 aspect ratio.
```

### 5.5 La explosión
Guardar como `ref/objetos/intro_explosion.jpeg` · chat de la calle (§4) · «¡PRRRF!» se escribe por código

```
New image, same drawing style, a single game effect: one enormous toxic gas explosion seen
from the front, a huge round comic blast with thick curling clouds of bright radioactive
green and yellow-green smoke bursting outwards in all directions, spiky flames of light
between the clouds, a blinding pale yellow-white core exactly in the center, a few chunks
of wood, stone and bread flying out inside the smoke. Round symmetrical shape, perfectly
centered, with a clear, bold, closed outline all around, everything connected in one
single shape, nothing cropped, small margin on all sides. Background: completely flat,
uniform light grey (#D8D8D8). No street, no sky, no text, no letters, no frame, no shadow.
Square image, 1:1 aspect ratio.
```

### 5.6 El vórtice
Guardar como `ref/objetos/intro_vortice.jpeg` · chat de la calle · sobre negro, para que la luz haga de transparencia; gira por código

```
New image, same drawing style, a single game effect: a giant swirling interdimensional
vortex seen exactly from the front, like a round whirlpool portal in the air. Thick
painted spiral arms of toxic green, violet and electric blue light turning towards the
center, small sparks and stars dragged along the arms, and a deep black hole exactly in
the center. Perfectly round and centered, rotationally symmetrical so it can be spun by
code, the outer edge made of torn curling wisps of green light. Nothing cropped, small
margin on all sides. Background: completely flat, pure black (#000000). No street, no
houses, no text, no frame. Square image, 1:1 aspect ratio.
```

### 5.7 El túnel
Guardar como `ref/fondos/intro_tunel.jpeg` · chat de la calle

```
New image, same drawing style: the inside of a psychedelic tunnel between dimensions, seen
in perfect one-point perspective looking straight into it, with the vanishing point
exactly in the center of the image, a small blinding white light at the end. The walls of
the tunnel are thick painted swirling bands of violet, magenta, electric blue, teal, toxic
green and amber energy, rushing towards the center like speed lines, with floating shards
of glass, clocks melting, broken window frames, doors, loaves of bread and cobblestones
stuck in the walls, getting smaller towards the center. The center and the middle of the
tunnel are empty. Fills the whole image from edge to edge. No people, no animals, no text,
no numbers on the clocks, no frame. Horizontal image, 16:9 aspect ratio.
```

### 5.8 La Tierra
Guardar como `ref/fondos/intro_tierra.jpeg` · chat de la calle

```
New image, same drawing style: planet Earth seen from space, painted like a storybook
illustration. A big round Earth in the center of the image, slightly low, showing Europe
and North Africa in front, deep blue oceans, green and brown land with bold simple shapes,
soft white painted clouds, a thin glowing blue atmosphere around it, the right side
falling into night shadow with tiny warm city lights. Behind it, a dark indigo starry sky
and a small cratered moon in the upper right corner. Calm and quiet. Nothing else: no
explosion, no satellites, no spaceships, no text, no frame. Horizontal image, 16:9 aspect
ratio.
```

### 5.9 Trozos de otros mundos
Guardar como `ref/objetos/intro_mundos.jpeg` · chat de la calle · se asoman por el túnel; el sexto es la grieta por la que se ve casa

```
New image, same drawing style. Sprite sheet for a 2D video game: exactly six separate big
irregular shards of broken magic glass in a 3x2 grid, each one alone in its cell, with
wide empty space between them, not touching each other or the edges. Every shard is a
jagged polygon with a thick glowing pale yellow edge, and through it, like through a
window, a different world is seen. Row 1: (1) a village where all the inhabitants are
small loaves of bread with faces, arms and legs; (2) the same medieval village street at
the bottom of the sea, with fish and seaweed; (3) the same village street made of cakes,
sweets and cream. Row 2: (4) the same village street in ghostly inverted colors, pale
violet and white houses under a white sky; (5) a jungle with giant mushrooms and a rolling
pin as tall as a tree; (6) a tall narrow vertical torn crack, shaped like a lightning
bolt, with the same thick glowing pale yellow edge, showing the warm bakery street at
night through it. Bold simple shapes. Background: completely flat, uniform light grey
(#D8D8D8). No shadows, no text, no letters, no frame, no grid lines. Horizontal image, 3:2
aspect ratio.
```

### 5.10 El escaparate, desde dentro
Guardar como `ref/fondos/intro_escaparate.jpeg` · chat de la calle · los cristales se vacían por código, y detrás se ve a Pansin y Eloise

```
New image, same drawing style: the inside of the rival's gloomy bakery at dusk, seen from
behind the counter looking out through his shop window. One very wide shop window with a
dark slate-blue wooden frame and only two thin vertical bars takes the center and right
side of the image. The glass panes are completely empty: flat, uniform light grey
(#D8D8D8), nothing drawn behind them, no reflections. Around the window, a dark, cold,
blue-grey interior: wooden wall, a shelf with a few sad stale loaves, cobwebs in the
corners, a small empty cash box and a dusty counter along the bottom edge. The left
quarter of the image is an empty dark wall in shadow. Lighting: the room is almost black,
with cold blue shadows and warm light coming only from the window edges. No people, no
animals, no text, no letters, no frame around the image. Horizontal image, 16:9 aspect
ratio.
```

### 5.11 La taza que tiembla
Guardar como `ref/fondos/intro_taza.jpeg` · chat de la calle · las ondas se mueven por código

```
New image, same drawing style: a dramatic macro close-up of a white coffee cup on its
saucer, standing on an old dark wooden bakery counter, seen from above at a steep angle,
very big, exactly in the center of the image. The surface of the black coffee, a wide dark
ellipse, trembles with four clear concentric ripple rings spreading from its center, as if
something huge were approaching. A few drops of coffee on the saucer, a little spoon
beside it, some bread crumbs on the wood. Warm light from the left, deep shadows, a faint
green glow reflected on the edge of the cup. Tense and quiet. Bold simple shapes. No
people, no hands, no text, no frame. Horizontal image, 16:9 aspect ratio.
```

### 5.12 Eloise, aplaudiendo
Guardar como `ref/personajes/amada_aplaude.jpeg` · chat nuevo, con `ref/personajes/amada.jpeg` adjunta · dos fotogramas

```
Draw exactly the same character as in the attached image, twice, side by side: same head,
same single eyebrow, same two big front teeth, same little mustache, same bun with the
small dusty blue bow, same mustard dress with the cream lace collar, same huge arms and
hands. Same drawing style, same colors and same proportions. Only the pose changes. Sprite
sheet for a 2D video game with exactly two figures, the two frames of a happy clapping
animation, same size, same height, same head angle, feet on the same line. Left figure:
both giant hands joined together in front of her chest, palms pressed, shoulders raised,
eyes squeezed shut with joy, big smile showing the two front teeth. Right figure: the same
instant with the hands apart, open, palms facing each other at chest height, eyes open and
bright, big open-mouthed smile. Exactly two hands on each figure. Whole body visible from
bun to feet, wide empty space between both figures, nothing touching the edges or cropped.
Soft warm light from the left, the right side falling into deep warm shadow. Background:
completely flat, uniform light grey (#D8D8D8). Absolutely no shadow under the feet. No
gradient, no texture, no floor, no motion lines, no text, no frame. Horizontal image, 3:2
aspect ratio.
```

---

## 6. El abrazo de Eloise

La escena jugable que sigue a la intro (boceto en `bocetos/abrazo.html`). Sustituye a los brazos recortados, que se veían pegados. Las tres, en el mismo chat y en este orden.

### 6.1 Tres poses de cuerpo entero
Guardar como `abrazo_poses.jpeg` · chat nuevo, con `ref/personajes/amada_enfadada.jpeg` y `ref/personajes/pansin_barriga.jpeg` adjuntas

```
Draw exactly these two characters, together, in the same drawing style, colors and
proportions as the attached images: the big strong woman in the mustard dress with the
cream lace collar, single eyebrow, little mustache and bun with the dusty blue bow, and the
short chubby man with the flat cap, dark curly hair, big curly black mustache, yellow
checked shirt and brown vest. She is taller than him. Sprite sheet for a 2D video game with
exactly three separate groups, side by side, the three moments of a comic bear hug from
behind. In every group she stands right behind him, her head above his cap, and her two
huge bare arms wrap all the way around his big belly from both sides, her hands locked
together in front, over his navel. The arms really press the body: the vest wrinkles under
them, the belly bulges above and below the forearms, and they cast a soft shadow on the
cloth. His own arms are free, above hers. Exactly two arms and two hands per character.
Left group: she has just grabbed him, firm but not squeezing, frowning. He looks sideways,
worried, hands half raised.
Middle group: she squeezes with all her strength, teeth clenched, leaning back and lifting
him off the floor. His belly is squashed like a balloon in the middle, cheeks puffed, eyes
wide open, arms stretched out to the sides, little legs hanging in the air, knees together.
Right group: both exhausted and still hugging, her grip loose, her chin resting on his cap,
one eyebrow side raised in disappointment. He has a shy, embarrassed smile, arms hanging,
messy hair, cap tilted.
Same size and same floor line in the three groups, whole bodies visible, wide empty space
between groups, nothing cropped or touching the edges. Soft warm light from the left, the
right side falling into deep warm shadow. Background: completely flat, uniform light grey
(#D8D8D8). No shadow on the floor, no gradient, no texture, no motion lines, no text, no
frame. Horizontal image, 16:9 aspect ratio.
```

### 6.2 De cerca, flojo
Guardar como `abrazo_cerca_1.jpeg` · mismo chat, adjuntando `gemini_temporal/intro_barriga.jpeg` · es donde se juega

```
New image, same characters and same drawing style as the attached close-up: an extreme
close-up of only his big round belly, seen from the front, filling the whole image from edge
to edge, no faces. Same brown vest stretched over the belly, same yellow checked shirt
showing through the opening in the middle, same checked sleeves at both sides. The vest has
three big brown buttons in a vertical line, all still holding.
Her two huge bare forearms come in from the left and right edges of the image, wrap around
the belly across its lower half and meet in the center, where her big strong hands are
locked together, fingers interlaced. She is only holding him, not squeezing yet: the
forearms rest on the cloth, follow its round shape, make a few soft wrinkles and cast a
soft shadow below. Exactly two hands. The upper half of the belly stays clear. Strong round
volume, warm light from the left, deep shadow on the right. Bold simple shapes. No text, no
frame. Horizontal image, 16:9 aspect ratio.
```

### 6.3 De cerca, apretando
Guardar como `abrazo_cerca_2.jpeg` · mismo chat · tiene que calcar el encuadre de la anterior, porque se pasa de una a otra

```
Exactly the same image, same framing, same position of the hands in the center, same
buttons, same light and same colors. Only one thing changes: now she squeezes with all her
strength. Her forearms sink deep into the belly and squash it in the middle, muscles and
veins tense, knuckles pale, fingers digging into the cloth. The belly bulges out like a
balloon above and below her arms, rounder and bigger. The vest is stretched to the limit,
with tense folds radiating from the hands and the buttons about to pop, pulling hard on
their threads. No other changes. No text, no frame. Horizontal image, 16:9 aspect ratio.
```

---

## 7. Las cartas

Un solo objeto grande por carta, para reconocerla en pequeño. Van dentro del medallón de `bocetos/cartas-aspecto-3.html`; el marco, la bolsa y el color de detrás los pone el código. Nada de desatascadores: ya son otra cosa en la partida.

### 7.1 Calma
Guardar como `cartas_calma.jpeg` · chat nuevo · Mano sospechosa, Pa'dentro y Salpicadura

```
Sheet of exactly three separate emblems for the cards of a 2D comedy video game about a filthy
bakery, side by side in one row.
Left: a big bubblegum-pink cartoon monster hand, open palm facing the viewer, five chubby
fingers spread wide, dirty brown smudges on the palm and fingertips, two little flies.
Middle: a huge round dark red cartoon mouth, lips puffed and shut around its meal, two big
square teeth, cheeks full, with a pair of old brown boots sticking out of it, soles up, and a
thick drop of drool.
Right: a white porcelain toilet bowl seen from the front, with a big brown mud splash bursting
out of it in the shape of a royal crown, a few round drops in the air.
Each emblem is one single big object, compact, about as wide as it is tall, with a very simple
and unmistakable silhouette that is still readable at thumbnail size. Few details, strong
contrast, its main colors clearly different from the other two. Same size for the three, wide
empty space between them, nothing cropped or touching the edges.
Art style: retro comic book illustration, thick dark brown ink outlines, warm slightly faded
colors, cel shading with a few hatching lines, grotesque and funny, never realistic or gory.
Warm light from the upper left. Background: completely flat, uniform light grey (#D8D8D8). No
shadow on the background, no gradient, no texture, no circles or frames around the emblems, no
text, no letters, no numbers. Horizontal image, 16:9 aspect ratio.
```

### 7.2 Dinero
Guardar como `cartas_dinero.jpeg` · chat nuevo · Fiebre del oro, Ojete al plato y Sin factura

```
Sheet of exactly three separate emblems for the cards of a 2D comedy video game about a filthy
bakery, side by side in one row.
Left: one fat, short glass fever thermometer, standing slightly tilted, with a big round bulb at
the bottom, filled with boiling liquid gold, its glass cracking at the top and bursting open,
shooting out a fountain of shiny plain gold coins. No scale marks on the glass.
Middle: one giant white cartoon eyeball with a green iris and a few red veins, sitting on a
small porcelain saucer like a boiled egg, looking down greedily at a single gold coin next to it.
Right: a big old steel pipe wrench, standing diagonally, its jaws gripping a thick roll of green
banknotes tied with a string. The banknotes are blank, with no signs or numbers.
Each emblem is one single big object, compact, about as wide as it is tall, with a very simple
and unmistakable silhouette that is still readable at thumbnail size. Few details, strong
contrast, its main colors clearly different from the other two. Same size for the three, wide
empty space between them, nothing cropped or touching the edges.
Art style: retro comic book illustration, thick dark brown ink outlines, warm slightly faded
colors, cel shading with a few hatching lines, grotesque and funny, never realistic or gory.
Warm light from the upper left. Background: completely flat, uniform light grey (#D8D8D8). No
shadow on the background, no gradient, no texture, no circles or frames around the emblems, no
text, no letters, no numbers. Horizontal image, 16:9 aspect ratio.
```

### 7.3 Chapuza
Guardar como `cartas_chapuza.jpeg` · chat nuevo · ¡Quieto ahí!, Manda narices y Para llevar

```
Sheet of exactly three separate emblems for the cards of a 2D comedy video game about a filthy
bakery, side by side in one row.
Left: one old, stretched wool sock with thick cream, red and teal stripes, pulled over an
invisible round head like a hood, opening at the bottom, its toe flopping to one side, one hole
with a surprised eye peeking through, two wavy green stink lines.
Middle: one enormous bubblegum-pink cartoon nose, seen from the front, with two big dark
nostrils and a few hairs, snobbishly raised, wearing a shiny golden monocle with a little chain
on its upper left side.
Right: a crumpled brown paper takeaway bag, standing, with big grease stains, a large bite torn
out of its upper corner showing teeth marks, and a burnt bread roll peeking out of the top.
Each emblem is one single big object, compact, about as wide as it is tall, with a very simple
and unmistakable silhouette that is still readable at thumbnail size. Few details, strong
contrast, its main colors clearly different from the other two. Same size for the three, wide
empty space between them, nothing cropped or touching the edges.
Art style: retro comic book illustration, thick dark brown ink outlines, warm slightly faded
colors, cel shading with a few hatching lines, grotesque and funny, never realistic or gory.
Warm light from the upper left. Background: completely flat, uniform light grey (#D8D8D8). No
shadow on the background, no gradient, no texture, no circles or frames around the emblems, no
text, no letters, no numbers. Horizontal image, 16:9 aspect ratio.
```

### 7.4 El cruasán con ojo
Guardar como `cartas_reverso.jpeg` · chat nuevo · el sol de detrás lo pone el código

```
One single emblem, centered, for the back of the cards of a 2D comedy video game: a mystical
golden-brown croissant seen from the front, horns pointing down, perfectly symmetrical, with one
big open all-seeing eye in its middle segment, heavy eyelid, calm and slightly suspicious look,
and a few crumbs floating around it. Solemn like a tarot card symbol, and ridiculous at once.
Very simple, unmistakable silhouette, readable at thumbnail size.
Art style: retro comic book illustration, thick dark brown ink outlines, warm slightly faded
colors, cel shading with a few hatching lines, grotesque and funny, never realistic or gory.
Warm light from the upper left. Background: completely flat, uniform light grey (#D8D8D8). No
shadow on the background, no gradient, no texture, no rays, no frame, no text, no letters.
Square image, 1:1 aspect ratio.
```

### 7.5 La mano, alienígena
Guardar como `cartas_mano.jpeg` · chat nuevo · sustituye a la de 7.1: es un trozo del jefazo final

```
One single emblem, centered, for a card of a 2D comedy video game: the severed-looking but
harmless cartoon hand of an alien blob monster, bubblegum pink, open palm facing the viewer,
raised as if saying hello. Six chubby, slightly wobbly fingers spread wide, each ending in a
round suction cup like a tree frog, thin webbing between them, a few round violet spots and
softly glowing violet veins on the palm, slimy shine. Instead of a wrist, it ends in three short
curly pink tentacles. It is also a filthy hand: dirty brown smudges on the palm and fingertips,
and two little flies. It must still read instantly as an open hand. Compact, about as wide as it
is tall, very simple and unmistakable silhouette, readable at thumbnail size. Few details, strong
contrast. Art style: retro comic book illustration, thick dark brown ink outlines, warm slightly
faded colors, cel shading with a few hatching lines, grotesque and funny, never realistic or
gory. Warm light from the upper left. Background: completely flat, uniform light grey (#D8D8D8).
No shadow on the background, no gradient, no texture, no frame, no text, no letters. Square
image, 1:1 aspect ratio.
```

### 7.6 Las dos pegatinas del precio
Guardar como `cartas_pegatinas.jpeg` · chat nuevo · sin letras: el precio lo escribe el juego

```
Sheet of exactly two separate blank price stickers for the junk food wrappers of a 2D comedy
video game, side by side. Left: a cheap supermarket promotion sticker, a wide starburst with many
short rounded points, bright yellow center with a thick red border and a thin cream line between
them, slightly wrinkled, its lower right corner peeling off and curling up showing the white
sticky back, one small greasy fingerprint on the border. Right: a luxurious but tacky wax seal
style price sticker, a wide scalloped golden foil rosette with a dark burgundy center and two
very short burgundy ribbon tails below, slightly crooked, with one shiny highlight and a small
bite taken out of its upper left edge. Both are wider than tall, seen from the front, and their
centers are large, flat, clean and completely empty, because the price will be written there
later. Few details, strong contrast, readable at very small size. Same size, wide empty space
between them, nothing cropped or touching the edges. Art style: retro comic book illustration,
thick dark brown ink outlines, warm slightly faded colors, cel shading. Background: completely
flat, uniform light grey (#D8D8D8). No shadow on the background, no gradient, no texture,
absolutely no text, no letters, no numbers, no symbols. Horizontal image, 16:9 aspect ratio.
```

### 7.7 La bolsa, sin teñir
Guardar como `cartas_bolsa.jpeg` · chat nuevo · plateada, para que el juego la tiña; el fondo es verde porque en gris no se recortaría

```
One single sealed, completely blank snack wrapper for a 2D video game, seen exactly from the
front, perfectly upright and centered, rectangular and portrait, about 5 units wide and 7 units
tall, filling almost the whole image height. Plain silver white foil, no print at all. The top
and bottom ends are heat sealed: a narrow flat band with fine vertical crimp lines and a neat
zigzag cut edge. Straight left and right sides. The bag is slightly puffed up with air: soft
shiny highlights down the sides, and crisp comic wrinkles and folds that start at both seals and
at the four corners and fade towards the middle. The center is calmer and smoother. Art style:
retro comic book illustration, thick dark brown ink outline around the bag, thinner ink lines for
the wrinkles, cel shading in three or four clear tones of neutral grey and white, no color tint.
Background: completely flat, uniform bright green (#00C040). No shadow on the background, no
gradient, no texture, no text, no letters, no logo, no barcode. Portrait image, 3:4 aspect ratio.
```

---

## 8. Las medallas

Cada una, del material de un objeto de su jefe. El centro va vacío: el dibujo del poder lo pone el código.

### 8.1 La medalla del Señor Oscuro
Guardar como `medalla_fuerza.jpeg` · chat nuevo · el acero abollado de su olla

```
One single big round medal for a 2D comedy video game, seen exactly from the front, centered. It
has been hammered by hand out of an old dented steel cooking pot: a thick, wide, slightly uneven
round rim of dark grey steel with dents, scratches, soot stains and eight big round rivets, and
the two short black pot handles still sticking out at the left and right sides. The rim surrounds
a perfectly round, completely empty, flat, very dark navy blue center that takes up two thirds of
the medal. Nothing at all inside the center. Clumsy and homemade, but proud, like a trophy.
Art style: retro comic book illustration, thick dark brown ink outlines, warm slightly faded
colors, cel shading with a few hatching lines. Warm light from the upper left, one strong
highlight on the steel. Background: completely flat, uniform light grey (#D8D8D8). No shadow on
the background, no gradient, no texture, no ribbon, no text, no letters, no numbers, no symbols.
Square image, 1:1 aspect ratio.
```
