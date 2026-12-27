# Guía de arte y sonido — Pansín

> Cómo se ve y cómo suena el juego, y cómo se producen sus assets.
> Lo técnico (formatos, carpetas, código) está en `docs/ESPECIFICACIONES.md`; el diseño, en `docs/GDD.md`.
> **Todo el apartado artístico está abierto a ajustes**: esta guía recoge el punto de partida y se irá afinando.

---

## 1. Identidad visual

**En una frase:** cómic retro cálido y gamberro, de una panadería de barrio que se vuelve más absurda cada día,
con personajes que destacan sobre fondos apagados y mucho "jugo" en cada acción.

| Aspecto | Decisión |
|---|---|
| Técnica | **Cómic retro**: contorno grueso de tinta, colores planos algo apagados, trama de puntos y grano de papel. Se genera con IA y se convierte con un script (§4) |
| Resolución del juego | Medidas en 960×540; se dibuja al doble, a 1920×1080 (ESPECIFICACIONES §3) |
| Personajes | 104 px de juego de alto, **de cintura para arriba** |
| Objetos | 32–64 px de juego |
| Paleta | **Cálida** (§2). Cada personaje usa 13–15 tonos planos sacados de su propia imagen |
| Contorno | **Tinta oscura y gruesa** alrededor de cada figura, y más fina en los detalles de dentro |
| Fondos frente a personajes | **Fondos más apagados** (menos saturación y contraste) para que lo jugable destaque |
| Luz | Una sola fuente cálida desde arriba a la izquierda; la de la ventana cambia durante el día (§3.2) |
| Vista | Frontal, desde detrás del mostrador. Del aprendiz (el jugador) **solo se ven las manos** |
| Animación | **Por código** (tweens). Tres imágenes por cliente, sacadas de una sola, más los efectos de enfado (§4.2). Sin spritesheets salvo excepción justificada |
| Efectos | **Mucho jugo**: partículas, sacudidas, destellos y números flotantes (§6) |
| Interfaz | **Dibujada a mano absurda** (§5) |

---

## 2. Paleta

Paleta **cálida** de referencia. La usan la interfaz, los efectos y todo lo que se dibuja por código. Los personajes no se
limitan a estos colores: el script reduce cada uno a unos pocos tonos propios, que deben **convivir** con ellos.

| Grupo | Colores |
|---|---|
| Oscuros y marrones | `#140c0a` `#24150f` `#3a2219` `#54321f` `#6e4528` `#8c5a32` `#a8743e` `#c4924f` `#ddb66c` |
| Mostazas | `#7a5a1c` `#a07a26` `#c49c34` `#e0c060` |
| Pieles | `#5e2e22` `#8a4632` `#b46a4c` `#d38f6a` `#ecb891` `#f7dcc0` |
| Grises | `#2c2a2c` `#444046` `#5e5a5e` `#7c7876` `#a09a92` |
| Rojos (enfado) | `#7a2a20` `#b04a34` |
| Azules (acento) | `#34485a` `#547088` `#7c9cb0` |

- `#1e130f` es el color de la **tinta** (contornos y líneas).
- **Los rojos vivos se reservan para el enfado** en la interfaz y los efectos. La ropa y los adornos pueden ser rojos.
- **Los azules son el acento frío:** se añadieron con la toquilla de la abuela. Usarlos con moderación, para que destaquen entre los marrones.

---

## 3. Escenario

### 3.1 La panadería cambia con los días
- **Día 1:** panadería clásica y creíble (mostrador de madera, vitrinas, harina, horno).
- **Cada día, más absurda:** se añaden elementos raros (un horno con ojos, cuadros que se mueven, una planta carnívora en la vitrina…), y algunos pueden ligarse a las mejoras compradas.
- **Cómo se produce, barato y coherente:** **un fondo base** más **capas de decorado absurdo** (sprites sueltos) que se van activando por día. No se dibujan 7 fondos distintos **de la tienda**; los jefes sí tienen el suyo (§3.4).

### 3.2 Luz de la jornada
- La luz pasa de **mañana** (cálida y clara) a **tarde** (naranja de atardecer) hasta la hora de cierre. Hace de **reloj sin interfaz**.
- **Se hace por código**: un tinte global más la luz de la ventana. No hace falta arte extra por cada momento del día.

### 3.3 Composición
- La zona jugable y la interfaz van en la **zona segura de 960×540**.
- El fondo son **dos imágenes**, porque los clientes van entre ellas: la **pared**, detrás (1200×160, lo que asoma en hora punta), y el **mostrador**, delante.
- Las dos se producen **más anchas (1200 px)** para cubrir los móviles alargados: los 120 px de cada lado son decorado sin nada jugable.
- **Distribución:** cola arriba y microjuego sobre el mostrador (GDD §11; medidas en ESPECIFICACIONES §3.2).
- Los personajes se usan **de cintura para arriba**: el mostrador tapa el resto, y así la cara es un 45 % más grande en el mismo hueco. Cuando un cliente se marcha, se resuelve por código sin enseñar las piernas *(cómo, por decidir)*.

### 3.4 Los mundos de los jefes
- **Un fondo por jefe** (GDD §6.3), de una sola imagen que ocupa toda la pantalla: 1200×540.
- **Tercio izquierdo vacío**, para el jefe en grande. **Los otros dos, tranquilos:** encima van el pedido y el microjuego, de unos 600 px de ancho **(ajustable)**.
- **Cada mundo tiene su color dominante**, para que se distinga de la tienda y de los demás al primer vistazo. Aquí sí se sale de los marrones cálidos.
- **Sin gente**, salvo la aldea del bohemio: figuras pequeñas y lejanas.
- **La persiana y las manías** llevan imágenes: la chapa, el candado, la llave y los bollos de la persiana, y la manía de cada jefe. El movimiento y el rollo de la persiana se hacen con código.

---

## 4. Producción de imágenes

### 4.1 Pipeline
```
Prompt (§4.3) → imagen IA → ref/<tipo>/<nombre> → ficha en tools/personajes/ → tools/comic.mjs → assets/sprites/ → revisión de la hoja de contacto
```
```bash
# Un personaje, con su hoja de contacto
node tools/comic.mjs abuela --hoja=<ruta.png>
# Todos
node tools/comic.mjs todos
```
- **Ficha de cada personaje** (`tools/personajes/<nombre>.mjs`): la imagen de origen, el número de tonos y, si ya tiene enfados, dónde están las cejas, la boca y la piel y qué gesto pone en cada estado.
- **El mismo resultado siempre:** el grano lleva semilla, así que volver a generar no cambia los archivos.
- **Fondos:** mismo filtro, más apagado y con la tinta más suave: `node tools/comic.mjs --fondo=<nombre>`. Su ficha va en `tools/fondos/` y el resultado, en `assets/backgrounds/`.
- **Objetos:** usarán el mismo filtro. El script todavía no los admite *(pendiente)*.
- **Herramientas:** Leonardo AI (gratis, admite imágenes de referencia) o Fooocus local. Para los retoques, Krita o GIMP.
- **Coherencia:** el mismo prompt (§4.3.1) y la **misma imagen de referencia de estilo** en cada personaje nuevo.
- **Nombres:** `snake_case`, sin tildes ni espacios: `<nombre>_<estado>.png`, como `abuela_enfadado.png`. Los estados son `tranquilo`, `alterado` y `enfadado`.
- **Retoque manual:** solo cuando la hoja de contacto lo pida, y mejor en la ficha que en el PNG, para no perderlo al regenerar. El objetivo es minutos por asset, no horas.

### 4.2 Los 3 estados de paciencia: una imagen de IA y tres sprites
De cada cliente se genera **una sola imagen** con IA, con expresión **tranquila** (prompt §4.3.1). El script cambia el gesto **antes** de aplicar el estilo, para que lleve la misma tinta, y guarda tres sprites. El juego cambia de sprite y añade por código lo que se mueve:

| Estado | En el sprite (script) | En el juego (código) |
|---|---|---|
| **Tranquilo** | La imagen, sin añadidos | Respiración |
| **Alterado** | Cejas fruncidas, párpados caídos y boca hacia abajo | Gota de sudor y un leve temblor |
| **Enfadado** | Cejas gruesas, boca gritando y piel enrojecida | Sacudidas y humo por las orejas |

- **Datos por cliente:** los del gesto van en su ficha (§4.1); los del juego son solo la posición de las orejas y la gota.
- **Los efectos usan la paleta** (§2) y el mismo contorno de tinta que los sprites.
- **Clientes sin cara humana:** cada efecto puede moverse o quitarse. Por ejemplo, a la baguette el humo le sale de la punta.
- **Por qué:** a este tamaño los gestos dibujados casi no se leen, las señales iguales se aprenden una vez y se genera un tercio de las imágenes.
- **Comprobación:** los tres estados se distinguen **de un vistazo** a tamaño real.

### 4.3 Plantillas de prompt
Se escriben en inglés porque los generadores siguen mejor las instrucciones así. Solo cambian los campos entre [CORCHETES].

**Reglas comunes, y por qué existen** (para no "arreglarlas" sin querer):
- **No se pide "cómic" ni contornos:** el script pone la tinta, la trama y el grano, iguales para todos. Si los dibuja la IA, cada personaje sale distinto.
- **Fondo gris liso:** el script recorta el fondo rellenando desde los bordes.
- **Sin sepia ni textura de papel:** en la prueba original, la dominante sepia convirtió un pantalón gris en marrón.
- **Formas grandes y detalles simples:** los detalles pequeños se pierden al pasar a colores planos.
- **Misma pose, luz y encuadre en todo:** es lo que más ayuda a la coherencia, más que cualquier ajuste posterior.

#### 4.3.1 Personajes
Se adjunta `ref/personajes/pansin.png` (el original) como referencia de estilo, en un chat nuevo por personaje.
```
Use the attached image only as a style reference: painterly rendering, soft volume,
side lighting, proportions and deadpan humor. Draw a completely different character.
Do not copy its face, mustache, clothes, pose, sepia tint, background or cropping.

Full-body character illustration for a 2D video game sprite.
Character: [QUIÉN ES + UNO o DOS rasgos muy exagerados]. Oversized head, about one
third of the total height. Large, clearly visible eyes. Eyebrows and mouth area clear
and unobstructed.
Clothing: [ROPA con colores].
Expression: calm, deadpan, completely serious despite looking ridiculous.

Framing: a single character, standing, [MANOS / POSE], three-quarter view turned
slightly to the left, both eyes visible, whole body visible from head to shoes,
centered, filling about 85% of the image height, small margin above and below.

Style: painterly storybook caricature with soft, rounded, sculpted volumes. Smooth
gradual shading from light to deep shadow. No black outlines, no line art, no flat
cel shading: shapes are separated by light and shadow. Large head, big nose, chunky
hands. Bold simple shapes, clear silhouette, no tiny details. Rich, deep, warm earthy
colors: dark browns, mustard, cream, with [COLOR DE ACENTO] as a small accent.

Lighting: soft warm light from the left, the right side falling into deep warm shadow.

Background: completely flat, uniform light grey (#D8D8D8). The character floats on the
plain background, absolutely no shadow under the feet. No gradient, no texture, no
floor, no other props, no text, no frame.
Neutral white balance: no sepia tint, no film grain, no paper texture.
Vertical image, 2:3 aspect ratio.
```

Ejemplo de campos (monja culturista):
```
Character: a sweet elderly nun with an absurdly muscular bodybuilder physique: gigantic
arms like hams, huge round shoulders, tiny legs. Small round kind face, rosy cheeks,
big round nose, thick grey eyebrows.
Clothing: long dark brown nun's habit with the sleeves ripped off by her muscles, dark
brown veil with a warm cream band, wide cream collar, rope belt, large mustard cross.
```
- **Lo gracioso, de cintura para arriba:** en la cola no se ve nada más.
- **Se piden los pies aunque no se usen:** así la IA encuadra a todos igual, y el recorte cae a la misma altura en cada uno.

#### 4.3.2 Objetos (productos, utensilios, decorado absurdo)
```
Single game item illustration: [OBJETO: qué es, forma, colores, material].
Front view seen slightly from above, as if lying on a bakery counter, centered,
filling about 80% of the image, nothing else in the image.

Style: warm storybook caricature illustration, bold simple shapes, clear silhouette,
slightly exaggerated and chunky proportions, soft cel-style shading with 2 or 3 tones.
Warm earthy colors.
Lighting: one soft warm light from the upper left.
Background: completely flat, uniform light grey (#D8D8D8). No shadow, no text, no frame.
Neutral white balance, no sepia, no texture. Square image, 1:1.
```
De 32 a 64 px de juego, según su importancia en pantalla.

#### 4.3.3 Fondos
```
Interior of a cozy small-town bakery seen from behind the shop counter, facing the
shop entrance: [DETALLES: vitrinas, estanterías, ventana, puerta, suelo…].
Empty of people. The counter runs along the bottom of the image.
Wide composition, with the important elements in the central area and only
secondary decoration near the left and right edges.

Style: warm storybook illustration with simple shapes, slightly muted colors and
lower contrast than the characters (it is a background). Warm earthy palette.
Lighting: soft morning light from a window on the left.
No text, no frame, no characters. Neutral white balance, no sepia.
Wide image, 21:9 aspect ratio.
```
- **La pared y el mostrador se generan por separado** (§3.3). Sus prompts concretos están en `docs/PROMPTS.md` §9.
- De los fondos no se borra nada: el **modo fondo** del script toma la franja que indica su ficha y la guarda al doble de su tamaño en el juego.
- Para el decorado absurdo de cada día, se usa la plantilla de **objetos** y se coloca como capa.

#### 4.3.4 Prompt negativo (solo Stable Diffusion / Fooocus)
```
pixel art, photo, photorealistic, 3d render, blurry, cropped, cut off feet,
multiple characters, gradient background, textured background, floor shadow,
sepia, film grain, paper texture, frame, text, watermark, extra fingers
```

### 4.4 Las manos del aprendiz
- Son el único "cuerpo" del jugador: aparecen en el mostrador y **dentro de los microjuegos** (amasando, cobrando, sacando el pan…).
- Un juego de manos base (abierta, señalando, agarrando) generado con la plantilla de objetos y reutilizado en todos los microjuegos.
- Los gestos concretos de cada microjuego, si hacen falta, se resuelven con animación por código sobre esas poses.

---

## 5. Interfaz: dibujada a mano absurda

- **Concepto:** como si el aprendiz la hubiera hecho con prisas. Trazos algo torcidos, garabatos, pegatinas, cinta adhesiva, tachones.
- **En el mismo cómic retro:** tinta gruesa, colores planos de la paleta y trazo irregular.
- **Elementos:** bocadillos de pedido, barra de reputación, botón de acción táctil, paneles de menú, evaluación de Pansín y elección de mejoras.
- **Producción:** a mano en Krita, GIMP o Inkscape (son formas simples) o generados como "doodle sticker" con la plantilla de objetos. Los paneles y bocadillos se dibujan en **9-slice**: las esquinas se mantienen y los lados se estiran, así sirven para cualquier tamaño.
- **Legibilidad por encima del chiste:** lo torcido es la decoración; los iconos de pedido, la reputación y el botón táctil se leen **al instante**. Tamaños mínimos en ESPECIFICACIONES §3.
- **Tipografía:** se elegirá con una **muestra visual**, una página con 4–5 fuentes gratuitas de aire de cómic escribiendo frases del juego. *(Pendiente.)*

---

## 6. Efectos ("jugo")

Todos **por código** (partículas y tweens de Phaser), con los colores de la paleta.

| Momento | Efectos |
|---|---|
| Acierto | Destello, estrellas o migas que saltan, "+X 🪙" flotando y un pequeño rebote del cliente |
| Acierto perfecto | Lo anterior, más grande, más un pequeño *hit-stop* (congelar 2–3 fotogramas) |
| Fallo | Sacudida corta de pantalla, nube de harina y el cliente que da un respingo |
| Cliente alterado o enfadado | Sudor y golpecitos con el pie; después tinte rojizo, temblor y humo (GDD §5.1) |
| Cliente que se va enfadado | Portazo, humo y la reputación que "cae" con un rebote |
| Eventos | Cada evento con su firma visual (apagón: linterna; harina: nube que se frota…) |

- **Accesibilidad:** un ajuste para **reducir sacudidas y destellos** (se guarda en `pansin.settings`).

---

## 7. Sonido

### 7.1 Música
- **Estilo:** mezcla de **chiptune** (base) y **acústica absurda** (acordeón, tuba, kazoo, pizzicato…). *A ajustar sobre la marcha.*
- **Capas dinámicas:** cada tema se compone en **pistas separadas** (*stems*) que suenan a la vez y se activan según la presión (más clientes, menos paciencia). Por eso todas las capas de un tema comparten **tempo, tonalidad y duración del bucle**.
- **Temas por situación:** día normal, hora punta, sabotajes, pedido especial y "Pansín en el baño".
- **Herramientas:** BeepBox o JummBox para la base chiptune; instrumentos reales grabados o CC0 para las capas acústicas.
- **Bucles sin cortes:** cada pista se exporta para que el final enlace con el principio.

### 7.2 Voces
- **Balbuceo sintético** generado por código: sílabas o pitidos con **tono, velocidad y timbre propios** de cada tipo de cliente y de Pansín.
- Ejemplos: la abuela, aguda y lenta; el caballero, grave y metálico (por la armadura); los 3 niños, tres voces agudas desacompasadas; el viajero del tiempo, con eco o invertido.
- Cambia con la emoción: más rápido cuando está alterado, más grave y entrecortado cuando está enfadado.

### 7.3 Efectos de sonido
- **Sintéticos (ZzFX):** interfaz y microjuegos (toques, aciertos, fallos, monedas, botón de acción). Son retro y coherentes.
- **Grabados (CC0 o propios):** ambiente y objetos reales (horno, campanilla de la puerta, bolsa de papel, masa). Puedes grabarlos con el móvil y limpiarlos en Audacity.
- **Variación:** los sonidos repetitivos llevan una pequeña variación de tono para no cansar.
- **Normalizar** las grabaciones a un volumen parecido antes de añadirlas.

### 7.4 Licencias
- Preferentemente **CC0**. Todo lo que no sea CC0 o propio se anota en `CREDITOS.md` en el mismo commit en que se añade.
- Fuentes de referencia: Kenney.nl, Freesound (filtrar por CC0), Sonniss GDC Bundle, OpenGameArt, FreePD.

---

## 8. Pendientes

| Tema | Estado |
|---|---|
| Regenerar a Pansín de cuerpo entero como personaje maestro | Hecho |
| Sprites de enfado de los personajes (§4.2) | Hecha la abuela; los demás, por tandas |
| Fondos en `comic.mjs` | Hecho; puesta la pared, falta el mostrador |
| Objetos en `comic.mjs` | Pendiente |
| Muestra visual de fuentes | Hecha: Ranchers para gritos y rótulos, Baloo 2 para lo que se lee |
| Colores de acento fríos en la paleta | Decidido: tres azules (§2) |
| Primer tema musical con capas | Pendiente |
| Parámetros de voz de cada tipo de cliente | Pendiente |
| Distribución de la pantalla | Decidida (§3.3) |
| Estilo visual | Decidido: cómic retro, en lugar de pixel art |
