# Jefes del modo infinito

> Ficha de cada jefe: aspecto, juego, sello y prompts de sus imágenes. Las reglas del modo están en `docs/INFINITO.md`, y cómo usar los prompts, en `docs/PROMPTS.md`.
>
> **Regla del autor:** cada jefe tiene un juego único, que no se repite con otro.

## Cómo se trabaja cada jefe (autor, 2027-01-01)

- **Qué son:** enemigos que te impiden avanzar, no clientes estrella como en la historia.
- **Primero, el boceto jugable.** Si convence, se pasa al juego con las correcciones que dé el autor.
- **Todos los bocetos llevan un botón para silenciar.**

## 1. El pirata, señor oscuro (dimensión espacial)

**Aspecto** (autor, 2027-01-01)

- El pirata de la historia, vestido al estilo de Darth Vader, con un toque casero sutil y cambios para que no sea una copia.
- **Traje aprobado (2027-01-01):** olla abollada de acero oscuro con la tapa de visera y la cara a la vista, pañuelo burdeos, delantal de cuero negro y capa negra rota por abajo. La parodia la cuentan el láser, la respiración, la Fuerza y la capa.
- Su sable es un **porro láser rojo**: tiene que intuirse que es un porro.
- La **barra de pan** del jugador también es un láser, **azul**.

**Su juego: Duelo a barrazos**

- Boceto jugable en `bocetos/duelo.html`. Al autor le gusta.
- **Por debatir cuando haya más dimensiones** (autor, 2027-01-01): alargarlo con más fases, con cuidado de que no se haga eterno.
- **Retoques del autor (2027-01-01), hechos en el boceto y en el juego:** su hoja sale siempre recta del mango después de un choque, y el porro se ve entero, dibujado y con brillo láser rojo, como la barra. Si pierde terreno, se consume por la punta.
- **Entrada** (autor, 2027-01-01): un segundo más a oscuras antes de encenderse los láseres. Se probó otra más larga, con el mechero fallando dos veces, y se descartó.
- **Respiración estilo Darth Vader, que se note** (autor, 2027-01-01): suena como una calada al porro, grave, corta y sin chasquido de válvula. Se elige en `bocetos/respiracion.html`. Se oye en la entrada, al quitarte la barra y cada pocos segundos de pelea.
- **Música (2027-01-01):** épica en serio, y sigue la pelea: entra al encender el porro, baja un poco cuando te quita la barra, sube en el choque y se corta al vencerlo. Elegida por el autor: «Final Count», de Kevin MacLeod, desde el segundo 45. Montada en el juego.
- **Sensación buscada:** épica, con choques potentes y animaciones fluidas, como un duelo de película.
- **La derrota** (autor, 2027-01-01): le cambia la cara a dolor, extiende el brazo en una pose dramática y se esfuma como la ceniza de un cigarro.
  - *Propuesto por Claude, sin confirmar:* se consume desde los pies hacia la mano extendida, con el borde en brasa. Solo queda la olla, que cae al suelo, y de la ceniza sale el sello.


**Ideas para darle más epicidad** (propuestas por Claude el 2027-01-01 a petición del autor; *sin decidir, para más adelante*)

1. **Duelo a oscuras** (la recomendada). A media pelea apaga el porro y se va la luz. Solo se ve la brasa cuando le da una calada, y eso delata por dónde viene el golpe. Aprovecha lo mejor de su entrada: la sombra y la respiración.
2. **La calada.** Con poca vida, se fuma medio porro de golpe: la hoja crece, el humo llena la pantalla y sus golpes llegan más pesados. Es su «segunda forma».
3. **Usa la Fuerza.** Arranca hornos y hogazas de la pared y te los lanza; se cortan con la barra. Enseña antes de tiempo el poder que ganarás con su sello.
4. **«Yo soy tu camello.»** La gran revelación, en mitad del choque de láseres. Cuesta muy poco: una frase, un silencio en la música y la cara de Pansin.
5. **El escenario se rompe.** Cada fase deja la nave peor: cortes al rojo en las paredes, tuberías sueltas y, al final, el ventanal hecho añicos.

**Su sello: la Fuerza.** Detalle en `docs/INFINITO.md`.

**Brazos y manos** (autor, 2027-01-01): los de piezas sueltas quedaban poco orgánicos. El jefe usa ahora poses enteras dibujadas (1.5 y 1.6) y tú, una mano que agarra el pan de verdad (1.7). De la lámina 1.2 solo se siguen usando la olla y el mango de pan.

**Las armas** (autor, 2027-01-01): las dos son láser enteras. La tuya, una barra de pan de luz azul, afinada como un sable; la suya, un porro de luz roja, con las vueltas del papel, la brasa y el humo. La comparación, en `bocetos/barra-laser.html`.

**Naves y objetos que pasan flotando:** los de la lámina `infinito_espacio_objetos_v1.jpeg`, todos de pan. Los enemigos (crucero y caza) van «quemados», en gris ceniza, para acercarlos a una guerra espacial sin copiar naves de Star Wars. Una lámina más parecida salió casi idéntica a las originales y no se usó; otra, con diseños intermedios, no la quiso hacer Gemini.

**El cielo** es una franja de la «otra dimensión» de la intro (`tools/fondos/infinito_espacio.mjs`).

**En el juego desde el 2027-01-01** (`src/microgames/duelo/`, con su README): `?infinito=jefe` en la partida, `?microgame=duelo` suelto. Sustituye al Comandante Migas y a su «¡Cázalos todos!», que siguen en el código sin usarse. Lo programó la sesión principal, no `microgame-dev`. El boceto, en `bocetos/duelo.html`.

**Falta:** sonidos grabados (los de ahora son sintéticos), el sello con su poder, que al vencer sigue siendo la carta comprada, y probarlo en un móvil.

### Imágenes

Hechas en Gemini el 2027-01-01, todas en el mismo chat. Los originales están en `gemini_temporal/`, sin copia en git; las fichas de conversión, en `tools/objetos/infinito_pirata*.mjs` y `tools/fondos/infinito_nave.mjs`.

| Nº | Imagen | Archivo | Estado |
|---|---|---|---|
| 1.1 | Con olla y capa, sin brazos | `infinito_pirata_casco.jpeg` | Hecha |
| 1.2 | Brazo, manos, mangos y olla | `infinito_pirata_piezas.jpeg` | Hecha |
| 1.3 | Derrotado | `infinito_pirata_pierde.jpeg` | Hecha |
| 1.4 | La nave, de fondo | `infinito_pirata_fondo.jpeg` | Hecha |
| 1.5 | Poses: guardia, arma el golpe, golpe abajo | `infinito_pirata_poses_1.jpeg` | Hecha |
| 1.6 | Poses: tajo lateral y la Fuerza | `infinito_pirata_poses_2.jpeg` | Hecha |
| 1.7 | Tu mano, con el mango y con la barra entera | `infinito_mano_sable.jpeg` | Hecha |
| 1.8 | El soldado esbirro | Por definir | Falta confirmar su juego |

### 1.1 Con olla y capa

Adjuntar `ref/personajes/pirata.jpeg`. Los brazos van aparte (1.2) para poder animarlos.

> **Primera versión, rechazada el 2027-01-01** por «intereses de proveedores de contenido de terceros»: casco negro con faldón, rejilla y panel en el pecho. Este es el traje nuevo, más propio, aprobado por el autor.

```
Create an image. Keep the same man as in the attached image: same face, droopy tired eyes,
goatee and mustache, black shoulder-length hair, same painterly style and proportions.
Change only his costume, pose and framing. Nothing in his mouth.

Character illustration for a 2D video game boss: a tired pirate who is also a baker,
dressed up as a fearsome villain with things from his own kitchen.
On his head, a big old dented dark steel cooking pot worn upside down as a helmet, with its
two side handles and the pot lid fixed above the forehead as a raised visor. His whole
face, from eyebrows to chin, is clearly visible and unobstructed, and his hair falls at
both sides. A burgundy pirate neckerchief around his neck. A long black leather baker's
apron. A long heavy black cape, ragged at the bottom, closed over both arms so that no arms
or hands are visible. Worn black boots.
Imposing from afar, homemade up close.
Expression: deadpan, tired of life, trying to look menacing.

Framing: a single character, standing, seen from the front, whole body visible from pot to
boots, centered, filling about 85% of the image height, small margin above and below,
nothing cropped. No weapon.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth gradual
shading from light to deep shadow. No black outlines, no line art, no flat cel shading.
Oversized head, about one third of the total height. Bold simple shapes, clear silhouette,
no tiny details. Blacks are dark bluish greys with visible highlights.

Lighting: soft warm light from the left.

Background: completely flat, uniform light grey (#D8D8D8), no shadow under the feet, no
gradient, no texture, no floor, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

### 1.2 Piezas

En el chat de la 1.1. Las hojas de los sables se dibujan por código.

```
Create an image. Use this same character as the reference for style, materials, colors and
lighting, but do not draw him. Draw a sheet of six separate game pieces on one image, well
apart from each other, nothing touching or overlapping, in a grid of three columns and two
rows.
Top row: 1. His forearm alone, straight and vertical, from elbow at the bottom to wrist at
the top, dark grey rolled-up shirt sleeve and the long cuff of a black leather glove,
without the hand. 2. His black leather glove closed in a tight fist, knuckles to the
viewer, as if gripping a thick vertical stick, but without the stick, with a short cuff at
the bottom. 3. His black leather glove wide open, fingers spread and slightly curled like a
claw, palm to the viewer, with a short cuff at the bottom.
Bottom row: 4. A thick short hilt, vertical, made of a hand-rolled cream paper tube,
slightly conical, with a twisted seam, a rolled cardboard filter at the bottom end and one
burnished metal ring at the top. 5. A thick short hilt, vertical, made from the crusty
golden end of a baguette with two scored cuts and one burnished metal ring at the top.
6. His old dented steel cooking pot alone, upside down, with its two handles.
No blades, no smoke, no fire. Style: painterly, soft sculpted volumes, smooth shading, no
line art. Bold simple shapes, no tiny details. Background: completely flat, uniform light
grey (#D8D8D8), no shadows on it, no gradient, no texture, no text, no numbers, no frame.
Landscape image, 3:2 aspect ratio.
```

### 1.3 Derrotado

En el chat de la 1.1. La ceniza y las brasas se hacen por código, sobre este dibujo.

```
Create an image. Same character, same costume, same style, lighting, size and plain light
grey background. Change only the pose and the face: a dramatic, theatrical defeat. One arm
is stretched out to the side and slightly up, black leather glove open, fingers spread,
reaching for something he cannot catch. The cape falls open behind him. The body leans back
a little. The face shows pain: eyes half shut, eyebrows raised in the middle, mouth open in
a groan. The whole face is visible. Nothing in his hands. Whole body and whole arm visible,
nothing cropped. No ash, no smoke, no fire, no particles, no text. Square image.
```

### 1.4 La nave

En el chat de la 1.1.

```
Create an image. Background for a 2D video game duel, in the same painterly style, without
any character. The great hall of an old spaceship that is also an industrial bakery: dark
riveted steel walls, a row of big old bread ovens glowing deep red on both sides, copper
pipes, and at the back a huge round window looking out to deep space, with a ringed planet
whose rings look like a glazed doughnut and a few distant stars. Wide, empty, polished dark
metal floor with faint reflections, seen from the front at eye level, horizon at about 60%
of the image height. The center is completely empty and calm, so that characters can be
placed on top. Symmetrical, solemn, cinematic, like the last duel of an epic adventure.
Mostly dark bluish greys and night blue, low contrast, with the dim red glow of the ovens as
the only accent. Bold simple shapes, no tiny details. No people, no creatures, no weapons,
no text, no numbers, no logos, no frame. Landscape image, 16:9 aspect ratio.
```

### 1.5 Poses, primera lámina

En el chat de la 1.1.

```
Create an image. Sprite sheet with three full-body fighting poses of this same baker pirate
character, same face, same dented cooking pot on his head, same burgundy neckerchief, black
apron, ragged black cape, dark grey rolled-up sleeves and black leather gloves, same style
and lighting. The three figures have the same size, stand side by side on the same ground
line and are well apart from each other, nothing touching. In every pose both hands really
grip one short thick cream paper tube hilt with a metal ring at its upper end, fingers
wrapped around it, natural anatomy, arms visible from shoulder to glove, cape open behind.
The hilt has no blade at all.
Pose 1, guard: knees slightly bent, both hands hold the hilt in front of his chest, hilt
pointing straight up.
Pose 2, wind-up: both arms raised, hands holding the hilt high beside his head on the right
side of the image, hilt pointing up and back, body coiled, ready to strike.
Pose 3, heavy downward strike towards the viewer: lunging forward, both arms stretched down
in front of him, hands low at the center, hilt pointing straight down.
Faces visible in all poses, deadpan, slightly clenched teeth in pose 3. Whole bodies
visible, nothing cropped. Background: completely flat, uniform light grey (#D8D8D8), no
shadows, no gradient, no texture, no floor, no smoke, no effects, no text, no numbers, no
frame. Landscape image, 3:2 aspect ratio.
```

### 1.6 Poses, segunda lámina

En el chat de la 1.1.

```
Create an image. Second sprite sheet of the same character, exactly the same costume, face,
size, style and lighting as the previous sheet, with two more full-body poses, side by side
on the same ground line, with a very wide empty gap between them, nothing touching.
Pose 4, side slash: lunging towards the left side of the image, torso turned, both arms
fully stretched to the left at waist height, both hands really gripping the same thick cream
paper tube hilt with a metal ring at its end, hilt pointing horizontally to the left, no
blade, cape flying behind him to the right, teeth clenched.
Pose 5, invisible power: one arm stretched out towards the left side of the image at
shoulder height, black glove open, fingers spread and curled as if pulling something from a
distance, the other hand holding the same hilt down beside his hip on the right side,
pointing down, no blade, intense tired stare.
Natural anatomy, whole bodies visible, nothing cropped. Background: completely flat, uniform
light grey (#D8D8D8), no shadows, no gradient, no texture, no floor, no smoke, no effects,
no text, no numbers, no frame. Landscape image, 3:2 aspect ratio.
```

### 1.7 Tu mano

En el chat de la 1.1.

```
Create an image. Same painterly style and lighting, but now a sheet with two separate game
pieces, side by side with a wide empty gap, nothing touching, without the pirate.
First-person view from a young baker's own eyes, as if the viewer were holding the object:
we see the back of his right hand, bare fair skin, and his forearm with a rolled-up cream
linen sleeve coming from the bottom edge of the image, slightly diagonal from the lower
right. Natural anatomy, five fingers firmly wrapped around the object, thumb crossing in
front.
Piece 1, on the left: the hand grips the lower part of a thick short hilt made from the
crusty golden end of a baguette with scored cuts and one burnished metal ring at the top,
hilt pointing straight up, no blade.
Piece 2, on the right: exactly the same hand and arm gripping the lower end of a whole, very
long, thin, straight golden baguette with diagonal scored cuts all along it, held like a
sword, pointing straight up, no metal ring, the whole baguette visible.
Bold simple shapes, no tiny details. Background: completely flat, uniform light grey
(#D8D8D8), no shadows on it, no gradient, no texture, no light effects, no text, no numbers,
no frame. Landscape image, 3:2 aspect ratio.
```
