# Aprender con Pansin — cómo funciona por dentro

> Guía didáctica para entender las herramientas del proyecto **con el código real del juego**.
> `MEMORIA.md` cuenta qué se hizo; este documento explica **cómo funciona y por qué**.
> Los fragmentos marcados como *(resumido)* están recortados para leerlos mejor. Las salidas y los errores de ejemplo
> son reales: se obtuvieron ejecutando las herramientas el 27 de diciembre de 2026.

## Cómo leer esta guía

No hace falta leerla de un tirón. Cada parte termina con **«Pruébalo»**, un experimento corto en tu propio proyecto.
Antes de experimentar, crea una rama para poder tirarlo todo sin miedo:

```bash
git switch -c experimentos      # crear una rama y pasar a ella
git restore .                   # deshacer los cambios sin guardar de archivos que ya existían
git switch main                 # volver al juego bueno
```

| Parte | Tema | Pregunta que responde |
|---|---|---|
| 1 | El mapa | ¿Qué hace cada herramienta y cuándo entra? |
| 2 | Node, npm y `package.json` | ¿Qué pasa al escribir `npm run dev`? |
| 3 | TypeScript | ¿Cómo caza errores antes de jugar? |
| 4 | Vite | ¿Cómo llega el código al navegador? |
| 5 | Phaser | ¿Cómo se pinta y se mueve un juego? |
| 6 | Arquitectura | ¿Por qué el código está partido así? |
| 7 | Un microjuego de punta a punta | ¿Cómo encaja todo en «¡SÁCALO!»? |
| 8 | Vitest y TDD | ¿Cómo se prueba la lógica? |
| 9 | Playwright | ¿Cómo se prueba el juego de verdad? |
| 10 | ESLint, Prettier y hooks | ¿Cómo se hacen cumplir las reglas? |
| 11 | Sonido | ¿Cómo se fabrica un sonido con código? |
| 12 | Imágenes | ¿Qué hace `comic.mjs` con un dibujo? |
| 13 | Guardado | ¿Cómo no perder la partida de nadie? |
| 14 | Git | ¿Cómo trabajan varios a la vez? |
| 15 | Tres errores reales | ¿Qué se aprende cuando algo falla? |
| 16 | Ejercicios y glosario | ¿Por dónde sigo? |

---

## 1. El mapa: quién hace qué

```
   TÚ ESCRIBES              LAS HERRAMIENTAS REVISAN            EL NAVEGADOR EJECUTA

  código .ts  ───────►  TypeScript: ¿encajan las piezas?
              ───────►  ESLint:     ¿se cumplen las reglas?
              ───────►  Prettier:   (lo deja bien colocado)
              ───────►  Vitest:     ¿la lógica acierta?
              ───────►  Vite  ─────────────────────────────►  Phaser pinta el juego
                                                                      ▲
                        Playwright abre un navegador y juega ─────────┘
```

Cada herramienta caza un tipo distinto de error, y ninguna sustituye a otra:

| Error | Quién lo caza |
|---|---|
| Pedir un `croissant` que no existe | TypeScript |
| Usar `Math.random()` en la lógica | ESLint |
| Que el pan se queme antes de tiempo | Vitest |
| Que un dibujo se salga de su zona | Playwright |
| Que el juego sea aburrido | Tú, jugando |

Las primeras son baratas y rápidas; las últimas, lentas y caras. Por eso conviene **cazar cada error lo más arriba
posible de la tabla**.

---

## 2. Node, npm y `package.json`

**JavaScript** es el lenguaje que entienden los navegadores. **Node.js** es un programa que lo ejecuta fuera de ellos, en
tu ordenador. El juego corre en el navegador, pero todas las herramientas corren en Node.

**npm** instala librerías y lanza tareas. Todo parte de `package.json`:

```json
"scripts": {
  "dev": "vite",
  "typecheck": "tsc -p tsconfig.json && tsc -p tsconfig.node.json",
  "build": "npm run typecheck && vite build",
  "test": "vitest run",
  "test:e2e": "playwright test"
}
```

`npm run dev` significa «busca `dev` y ejecuta `vite`». El `&&` de `build` quiere decir «sigue solo si lo anterior fue
bien»: **si los tipos no encajan, no hay versión final**.

### Dos clases de librerías

| Sección | Qué contiene | ¿Llega al jugador? |
|---|---|---|
| `dependencies` | `phaser`, `zzfx`, `pink-trombone-mod` | Sí |
| `devDependencies` | TypeScript, Vite, Vitest, Playwright, `sharp`… | No |

### Por qué las versiones son exactas

Pone `"phaser": "4.3.0"` y no `"^4.3.0"`. El `^` permite instalar versiones más nuevas, y con él dos ordenadores podrían
tener juegos ligeramente distintos. `package-lock.json` hace lo mismo con las librerías de las que dependen las tuyas.

`node_modules/` es donde se descarga todo. Pesa mucho y se regenera con `npm install`, así que no se guarda en git.

> **Pruébalo.** Ejecuta `npm run typecheck`. Si no imprime errores, todo encaja.

---

## 3. TypeScript

### 3.1 La idea

TypeScript es JavaScript con **tipos**: anotaciones que dicen qué forma tiene cada dato. Antes de ejecutar nada, un
programa llamado `tsc` comprueba que todo encaja. Después los tipos **se borran**: el navegador nunca los ve.

Dos consecuencias importantes:

- Los tipos no hacen el juego más lento.
- Los tipos **no protegen de los datos que llegan de fuera**, como una partida guardada. Eso hay que comprobarlo con
  código normal (parte 13).

### 3.2 Uniones: solo estos valores

```ts
export type MoodState = 'calm' | 'upset' | 'angry';
export type PauseReason = 'menu' | 'hidden' | 'rotate';
```

`|` se lee «o». Un cliente está `calm`, `upset` o `angry`, y nada más. Si escribes `clock.pause('comer')`:

```
error TS2345: Argument of type '"comer"' is not assignable to parameter of type 'PauseReason'.
```

En JavaScript normal, esa errata no daría error: el juego simplemente se portaría raro, y lo descubrirías jugando.

### 3.3 Interfaces: la forma de un objeto

```ts
export interface MicrogameResult {
  success: boolean;
  score: number;
  timeLeftMs: number;
}
```

Todo resultado tiene esos tres campos. Fíjate en el nombre `timeLeftMs`: **la unidad va en el nombre** (`Ms`,
milisegundos). TypeScript no distingue segundos de milisegundos, porque los dos son `number`; el nombre sí avisa.

Algunos adornos que verás mucho:

| Escrito | Significa |
|---|---|
| `product?: ProductId` | Puede faltar |
| `readonly products` | No se puede reasignar |
| `readonly ProductId[]` | Una lista que no se puede modificar |
| `number \| undefined` | Un número, o nada |

### 3.4 Sacar tipos de los datos

Este es uno de los trucos más útiles del proyecto (`src/core/recipes.ts`, *resumido*):

```ts
export const PRODUCT_IDS = ['pan_rebanadas', 'barra', 'magdalena', 'tarta' /* … */] as const;
export type ProductId = (typeof PRODUCT_IDS)[number];
```

Paso a paso:

1. `as const` dice «esta lista no cambia nunca», y TypeScript recuerda los textos exactos en lugar de «una lista de textos».
2. `typeof PRODUCT_IDS` es el tipo de esa lista.
3. `[number]` significa «el tipo de cualquiera de sus elementos».

Resultado: `'pan_rebanadas' | 'barra' | 'magdalena' | …`. **La lista se escribe una vez** y sirve para recorrerla en el
juego y como tipo. Si añades un producto, el tipo se actualiza solo.

Y entonces viene lo bueno:

```ts
export const RECIPES: Readonly<Record<ProductId, readonly RecipeStep[]>> = {
  barra: ['amasar', 'hornear'],
  tarta: ['amasar', 'hornear', 'decorar'],
  // …
};
```

`Record<ProductId, X>` significa «un objeto con **una entrada para cada** producto». Si añades `croissant` a la lista y
olvidas su receta, no compila. Y si pides una receta inexistente:

```
error TS2339: Property 'croissant' does not exist on type 'Readonly<Record<"pan_rebanadas" | "barra" | …
```

### 3.5 Uniones discriminadas: la pieza estrella

Hay dos clases de microjuego. Los **pasos** preparan un producto; los **imprevistos** irrumpen sin saber qué se cocina.

```ts
export interface StepDefinition extends BaseDefinition {
  kind: 'step';
  products: readonly ProductId[];
  create(ctx: StepContext): MicrogameInstance;
}
export interface IncidentDefinition extends BaseDefinition {
  kind: 'incident';
  create(ctx: MicrogameContext): MicrogameInstance;
}
export type MicrogameDefinition = StepDefinition | IncidentDefinition;
```

`kind` es la **etiqueta** que los distingue. Si intentas leer `products` sin mirar la etiqueta:

```
error TS2339: Property 'products' does not exist on type 'MicrogameDefinition'.
  Property 'products' does not exist on type 'IncidentDefinition'.
```

Tiene razón: podría ser un imprevisto. Hay que preguntar primero:

```ts
const products = definition.kind === 'step' ? definition.products : [];
```

Tras el `?`, TypeScript **ya sabe** que es un paso. Esto se llama *estrechar* el tipo. La alternativa sería una sola ficha
con `products?` opcional, pero entonces nada impediría crear un paso sin productos.

El mismo patrón aparece en los cambios de paciencia, las capas de sonido y el resultado de cargar una partida:

```ts
export type LoadResult<T> =
  | { status: 'empty' }
  | { status: 'ok'; data: T }
  | { status: 'recovered'; data?: T; backupSaved: boolean }
  | { status: 'unsupported'; version: number };
```

Solo hay `data` segura si el estado es `ok`. **Los estados imposibles no se pueden ni escribir.**

### 3.6 Genéricos: tipos con hueco

```ts
export function pick<T>(rng: Rng, items: readonly T[]): T
```

`T` es un hueco que se rellena al usarla. Si le das una lista de productos, devuelve un producto; si le das números, un
número. Sin genéricos habría que hacer una función por tipo, o renunciar a saber qué devuelve.

El bus de eventos lo lleva más lejos:

```ts
on<K extends keyof E>(event: K, handler: (data: E[K]) => void): () => void;
```

- `E` es el mapa de eventos: nombre → datos que lleva.
- `keyof E` son los nombres de ese mapa.
- `E[K]` son los datos **de ese evento en concreto**.

Así, al escuchar `pointerDown` recibes una posición, y al escuchar `action`, nada. El editor te lo autocompleta.

### 3.7 La forma manda, no el nombre

TypeScript comprueba la **forma**. `core/save.ts` pide esto:

```ts
export interface KeyValueStore {
  get(key: string): string | null;
  set(key: string, value: string): boolean;
}
```

Cualquier objeto con esos dos métodos sirve, sin declarar nada. En el juego se le pasa el almacén del navegador y en las
pruebas uno en memoria. El guardado no nota la diferencia.

**La cara B, con un caso real del proyecto.** La prueba del ritmo máximo pasa `speed` a una función cuyo tipo,
`HarnessOptions`, no lo declara, y TypeScript no protesta. Solo vigila los campos de más si escribes el objeto en la misma
llamada; si va en una variable, mira que estén los necesarios y no los sobrantes. Funciona porque los campos se copian con
`...order`, pero lo correcto sería añadir `speed?: number` al tipo. Es un buen primer arreglo para ti.

### 3.8 La configuración: `tsconfig.json`

| Opción | Qué hace |
|---|---|
| `strict` | Activa las comprobaciones serias; entre ellas, que nada pueda ser `null` sin avisar |
| `noUncheckedIndexedAccess` | `lista[0]` puede no existir, así que obliga a contemplarlo |
| `noUnusedLocals` | No deja variables sin usar |
| `verbatimModuleSyntax` | Obliga a marcar con `import type` lo que solo es un tipo |
| `noEmit` | Solo revisa; el JavaScript lo genera Vite |

`noUncheckedIndexedAccess` es de las más valiosas y no viene con `strict`:

```ts
const precios = [100, 200];
const doble = precios[0] * 2;   // error TS2532: Object is possibly 'undefined'.
```

Hay dos salidas: comprobarlo, o escribir `precios[0]!`. El `!` significa «confía en mí, existe». **Cada `!` es una
promesa tuya**: si te equivocas, TypeScript ya no te protege.

`import type` importa solo el tipo, y desaparece al compilar. Gracias a eso, `microgames/types.ts` puede mencionar tipos de
Phaser sin arrastrar Phaser entero.

### 3.9 Sintaxis que verás por todas partes

| Escrito | Significa | Ejemplo del juego |
|---|---|---|
| `a ?? b` | `b` solo si `a` es `null` o `undefined` | `variant ?? randomInt(…)` |
| `a?.b` | Si `a` no existe, no sigas | `flow?.advance(gameMs, …)` |
| `a ??= b` | Rellena `a` si estaba vacío | `subscriptions[event] ??= new Set()` |
| `{ ...a, x: 1 }` | Copia de `a` cambiando `x` | `{ ...old, clue: false }` |
| `const { x, y } = p` | Saca campos a variables | `({ x, y }) => …` |
| `4_500` | 4500, más legible | `maxStepMs: 30_000` |

`??` no es lo mismo que `||`. Con `variant || 3`, la variante `0` se trataría como vacía y saldría `3`. Con `??` se respeta
el cero. Es un error clásico.

> **Pruébalo.** En `src/core/recipes.ts` añade `'croissant'` a `PRODUCT_IDS` y ejecuta `npm run typecheck`. Los errores
> son tu **lista de tareas**: la receta, el precio, cómo se pide… Los dibujos no salen, porque su tipo permite que falten.

---

## 4. Vite

### 4.1 Dos trabajos distintos

**Mientras programas** (`npm run dev`) es un servidor. El navegador pide un archivo `.ts`, y Vite le quita los tipos y se lo
da al momento. Solo procesa lo que se pide, y al guardar actualiza la página.

**Para publicar** (`npm run build`) junta todo, quita lo que sobra, lo comprime y lo deja en `dist/`. Tu juego queda en un
`index.html`, un archivo de código de 2,4 MB y las imágenes y sonidos. Son archivos estáticos: cualquier alojamiento
sencillo sirve, sin servidor propio.

Los nombres llevan una huella del contenido, como `index-Bj3_TPRG.js`. Si el archivo cambia, cambia su nombre, y así el
navegador nunca enseña una versión vieja guardada.

> Vite **no comprueba los tipos**: solo los borra. Por eso `build` ejecuta antes `typecheck`.

### 4.2 Importar imágenes

```ts
import mouthUrl from './assets/horno_boca.webp';
```

Esto no es JavaScript normal: lo entiende Vite. `mouthUrl` acaba siendo la dirección final de la imagen. Si la borras, falla
al construir y no cuando alguien está jugando.

Para cargar muchas de golpe se usa un patrón (`PreloadScene.ts`, *resumido*):

```ts
const SPRITES = import.meta.glob<string>(
  ['../../assets/sprites/*_grande{,_mania,_gana,_pierde}.webp'],
  { eager: true, query: '?url', import: 'default' },
);
```

Al añadir un sprite con ese nombre, se carga solo. La pega: **todo lo que encaje viaja**, se use o no. Es uno de los sitios
por donde empezar a mirar los 60 MB actuales.

### 4.3 Código que solo existe en desarrollo

```ts
if (import.meta.env.DEV) {
  Object.assign(window, { __pansin: { game, clock, advance /* … */ } });
}
```

`import.meta.env.DEV` vale `true` en desarrollo y `false` al publicar. Vite ve un `if (false)` y **borra el bloque entero**.
Lo he comprobado: `__pansin` no aparece en `dist/`. Ese «mando a distancia» es lo que usan las pruebas, y el jugador no puede
hacer trampas con él.

### 4.4 Un añadido propio

`vite.config.ts` contiene un pequeño *plugin* que, en desarrollo, guarda en `registros/` el resumen de cada jornada. Una
página web no puede escribir archivos en tu disco, pero el servidor sí. La página se lo manda y él lo guarda.

> **Pruébalo.** Con `npm run dev` abierto, cambia `instruction: '¡SÁCALO!'` en `src/i18n/es.ts` y guarda.
> Después ejecuta `npm run build` y `npm run preview` para jugar a la versión final.

---

## 5. Phaser

### 5.1 El bucle: un juego es un libro animado

Unas 60 veces por segundo, el juego hace lo mismo: mira cuánto tiempo ha pasado, actualiza el mundo y lo pinta. Cada
vuelta es un **fotograma**, de unos 16,7 ms.

```ts
update(_time: number, delta: number): void {
  this.tick(delta);          // delta: milisegundos desde el fotograma anterior
}
```

**Por qué importa `delta`.** Si restaras «1 de paciencia por fotograma», en una pantalla de 144 Hz los clientes se
enfadarían más del doble de rápido. Restando según el tiempo pasado, el juego va igual en todas partes.

### 5.2 Escenas

Una **escena** es una pantalla con vida propia. Pueden estar varias activas, apiladas. El orden de la lista en `main.ts` es
el orden en que se pintan:

```
Boot → Preload → Menu → Shop → Microgame → Story → Results → SaveNotice → SoundButton
                          └──── el microjuego se pinta encima de la tienda
```

Por eso, durante un microjuego, sigues viendo a los clientes: la tienda no se ha cerrado, está debajo.

Cada escena pasa por estos momentos:

| Método | Cuándo | Para qué |
|---|---|---|
| `init(datos)` | Al abrirse | Recibir datos y dejar todo a cero |
| `preload()` | Después | Cargar imágenes |
| `create()` | Con todo cargado | Crear los objetos |
| `update()` | Cada fotograma | Mover y repintar |

**Trampa clásica:** Phaser **reutiliza** el objeto de la escena. Si no reinicias sus variables en `init`, la segunda partida
empieza con restos de la primera. Por eso `MicrogameScene.init` vuelve a poner `playedMs = 0`, `settled = false`…

### 5.3 Los objetos que se pintan

| Objeto | Qué es |
|---|---|
| `image` | Un dibujo |
| `text` | Un texto |
| `graphics` | Formas dibujadas con código |
| `container` | Una caja que agrupa otros: si la mueves o encoges, van todos juntos |

- **`setDepth`** decide quién tapa a quién: más alto, más delante.
- **`setOrigin(0.5, 0)`** dice qué punto del objeto se coloca en `x, y`; aquí, el centro de su borde superior.
- **`setScale(0.5)`** lo pinta a la mitad.

### 5.4 960×540, pero nítido

Todo el código habla en **píxeles de juego** (960×540). El lienzo real es el doble (1920×1080) y las imágenes se guardan al
doble. Así las cuentas son sencillas y se ve nítido en un monitor normal.

Para saber qué tocas, hay que hacer el camino inverso, de la ventana al juego:

```ts
x: ((clientX - bounds.left) * view.canvasWidth) / bounds.width - view.margin,
```

En palabras: «a qué distancia del borde del lienzo has tocado, en proporción a su ancho, menos el decorado lateral».

### 5.5 Limpiar lo que se crea

Cuando un microjuego acaba, hay que destruir sus dibujos y cancelar sus escuchas. Si no, se acumulan: es una **fuga**. En
una jornada con decenas de microjuegos se notaría en tirones o en toques fantasma.

```ts
const off = input.on('pointerDown', …);   // escuchar devuelve cómo dejar de hacerlo
// …
destroy() { off(); view.destroy(); }
```

Que «suscribirse» devuelva «la función para cancelar» es un patrón muy cómodo: no puedes perder la referencia.

> **Pruébalo.** En `src/microgames/hornear/view.ts` cambia `spacing: 270` por `200` y juega con
> `http://localhost:5173/?microgame=hornear`, o el puerto que te indique Vite.

---

## 6. Arquitectura: por qué está partido así

### 6.1 El que decide y el que pinta

```
   PRESENTACIÓN  (Phaser, sonido, navegador)     src/scenes, src/ui, view.ts
        │  usa
        ▼
   LÓGICA        (reglas puras)                  src/core, logic.ts
```

La flecha solo va hacia abajo. La lógica **no sabe que existe una pantalla**.

Piensa en un partido: el árbitro decide si es gol, y la televisión lo enseña. Se puede cambiar de cadena sin cambiar el
reglamento, y comprobar el reglamento sin ninguna cámara.

La recompensa: más de dos mil pruebas pueden ejecutarse sin abrir un navegador.

### 6.2 El tiempo es un dato

`src/core/clock.ts` nunca mira la hora. **Se la dan** *(resumido)*:

```ts
advance(dtMs) {
  if (pauseReasons.size > 0 || !Number.isFinite(dtMs) || dtMs <= 0) return 0;
  const simulatedMs = Math.min(dtMs, maxStepMs) * timeScale;
  nowMs += simulatedMs;
  return simulatedMs;
}
```

Con unas pocas líneas se resuelven cuatro problemas:

1. **Pausa.** Si hay algún motivo, el tiempo no pasa para nadie.
2. **Cámara lenta.** Multiplicas por `timeScale` y afecta a todo a la vez.
3. **Volver de otra pestaña.** Sin el `Math.min`, tras un minuto fuera llegaría un salto de 60 segundos y todos los
   clientes se irían de golpe.
4. **Pruebas.** Se puede avanzar un día entero al instante.

**Un detalle precioso:** la pausa no es un sí o no, sino un **conjunto de motivos**. Si abres el menú (`menu`) y cambias de
pestaña (`hidden`), al volver a la pestaña debe seguir en pausa porque el menú sigue abierto. Con un simple `paused = false`
se reanudaría por error.

### 6.3 El azar es un dato

`Math.random()` da algo distinto cada vez, y un fallo que no puedes repetir es casi imposible de arreglar. Con **semilla**,
el azar se puede repetir. Salida real:

```
semilla "a"              0.62168…  0.30822…  0.36686…
semilla "a", otra vez    0.62168…  0.30822…  0.36686…
semilla "b"              0.29385…  0.34445…  0.09636…
```

El algoritmo se llama *mulberry32*: guarda un número, lo revuelve con sumas, multiplicaciones y desplazamientos de bits, y
devuelve un decimal entre 0 y 1. No es azar de verdad, solo lo parece. Para un juego sobra; **para contraseñas no serviría**.

**Flujos separados** (`src/microgames/launch.ts`):

```ts
variant: variant ?? randomInt(createRng(`${seed}/variante`), 0, definition.variants - 1),
rng: createRng(`${seed}/juego`),
```

¿Por qué no un solo generador? Porque sería una cola de números compartida: si alguien consume uno más, cambia todo lo que
viene detrás. Con un flujo por tema, forzar la variante no altera el resto de la partida.

### 6.4 La entrada es un dato

Los microjuegos no escuchan teclas ni ratones. Escuchan **acciones**: `pointerDown`, `steer`, `action`. Un traductor
convierte lo real en eso:

```
  ratón ─┐
  dedo  ─┼─► InputManager ─► acciones ─► microjuego
  tecla ─┘                       ▲
                bot de pruebas ──┘
```

El bot entra **por la misma puerta** que el jugador. No existe un «ganar automáticamente»: si el bot gana, es que se puede
ganar tocando.

Además, a cada microjuego se le presta una entrada **recortada** (`scopedInput.ts`): solo recibe toques que empezaron en su
zona, en sus propias medidas. No puede entrometerse en la tienda ni aunque quiera.

### 6.5 El bus de eventos: avisar sin conocer

Cuando un cliente se enfada, tienen que enterarse el dibujo, el sonido y el marcador. Si la lógica los llamara uno a uno,
tendría que conocerlos. En lugar de eso, lo **anuncia**, y se entera quien esté escuchando. Añadir un sonido nuevo no
obliga a tocar la regla.

La pega: cuesta más seguir el hilo de quién reacciona a qué. Por eso `patience.ts` no usa el bus, sino algo más simple:
**devuelve** la lista de cambios. Para piezas pequeñas, devolver suele ser mejor que avisar.

### 6.6 Dar en vez de coger

```ts
createOven({ difficulty, variant, durationMs, rng });
```

El horno no fabrica su azar ni busca su dificultad: **se lo dan**. Esto se llama *inyección de dependencias*, un nombre
imponente para una idea sencilla. Gracias a ella, en las pruebas le das un azar conocido, y en el sonido, un altavoz mudo.

> **Pruébalo.** Juega dos veces con la misma semilla: `?seed=pansin`. El azar que decide el juego será el mismo.

---

## 7. Un microjuego de punta a punta: «¡SÁCALO!»

La carpeta `src/microgames/hornear/` tiene cinco archivos, y cada uno un papel:

| Archivo | Papel |
|---|---|
| `logic.ts` | El árbitro: cuándo está dorado, cuándo se quema, cuántos puntos |
| `logic.test.ts` | Quien vigila al árbitro |
| `view.ts` | El dibujante |
| `index.ts` | El enchufe: une los dos y cumple el contrato |
| `README.md` | Las instrucciones |

### 7.1 La lógica

```ts
export type PieceState = 'raw' | 'golden' | 'burnt' | 'out';

const LEVELS = {
  1: { pieces: 2, golden: 0.24, /* … */ mistakes: 1 },
  3: { pieces: 3, golden: 0.17, /* … */ mistakes: 0 },
};
```

La dificultad **son datos**, no un montón de `if`. Para ajustar el juego se cambia una tabla.

El estado de una pieza **se calcula, no se guarda** *(resumido)*:

```ts
const stateOf = ({ start, outAtMs }) => {
  if (outAtMs !== undefined) return 'out';
  if (elapsedMs < start) return 'raw';
  return elapsedMs < start + goldenMs ? 'golden' : 'burnt';
};
```

Si guardaras `estado = 'golden'` además del tiempo, tendrías dos verdades que podrían contradecirse. Con una sola fuente y
una cuenta, es imposible.

Esta es la partida real de dificultad 1 con la semilla `"a"`, si no tocas nada:

```
   0 ms   cruda    cruda
1490 ms   cruda    DORADA
2530 ms   DORADA   DORADA
2570 ms   DORADA   QUEMADA  →  { success: false, score: 0, timeLeftMs: 1930 }
```

La cuenta sale: el dorado dura 0,24 × 4500 = 1080 ms, y 1490 + 1080 = 2570. Fíjate también en que durante 40 ms están las
dos doradas a la vez: ahí está la gracia del juego.

### 7.2 El enchufe

```ts
const off = input.on('pointerDown', ({ x, y }) => {
  if (!started || ended) return;
  const mouth = view.targets.findIndex((target) => target.contains(x, y));
  if (mouth < 0) return;
  // …
  oven.takeOut(mouth);        // la lógica decide
  // …
  refresh();                  // la vista enseña lo decidido
});
```

El viaje de un toque: **navegador → `InputManager` → entrada recortada → `index.ts` → lógica → vista**.

### 7.3 Promesas: «ya te avisaré»

El microjuego no sabe cuándo acabará, así que entrega una **promesa**: un vale que se canjea al terminar.

```ts
let resolve!: (result: MicrogameResult) => void;
const result = new Promise<MicrogameResult>((done) => (resolve = done));
// … al acabar:
resolve(oven.result);
```

Quien lo lanzó escribe `instance.result.then((result) => …)`. Una promesa **solo se cumple una vez**, y eso encaja perfecto
con «una partida tiene un único resultado».

### 7.4 El contrato y la red de seguridad

Como todos los microjuegos cumplen `MicrogameDefinition`, la tienda no conoce ninguno: abre cualquiera igual. Añadir otro es
una carpeta y una línea en `registry.ts`.

`MicrogameScene` se protege de los que fallen: si uno no se crea, lo cierra; si no acaba a tiempo, lo da por perdido y lo
anota en la consola. Un microjuego roto no debe tirar el día entero.

> **Pruébalo.** En `hornear/logic.ts` cambia el `golden: 0.24` del nivel 1 por `0.5` y juega. Luego ejecuta
> `npx vitest run src/microgames/hornear` y mira si alguna prueba se queja, y por qué.

---

## 8. Vitest y TDD

### 8.1 Una prueba por dentro

```ts
describe('reloj simulado', () => {
  it('solo se reanuda al quitar todos los motivos de pausa', () => {
    const clock = createClock();              // 1. preparar
    clock.pause('menu');
    clock.pause('hidden');
    clock.resume('hidden');                   // 2. actuar
    expect(clock.paused).toBe(true);          // 3. comprobar
    clock.resume('menu');
    expect(clock.paused).toBe(false);
  });
});
```

- `describe` agrupa, `it` es un caso y `expect` es la comprobación.
- El nombre es **una frase que describe una regla**. Si falla, el mensaje ya te dice qué se ha roto.

| Comprobación | Úsala para |
|---|---|
| `toBe(x)` | Números, textos, sí o no |
| `toEqual(x)` | Objetos y listas: compara el contenido |
| `toMatchObject(x)` | Que tenga al menos esos campos |
| `toThrow(RangeError)` | Que se queje como debe |
| `toBeCloseTo(x)` | Decimales |

`toBeCloseTo` existe porque `0.1 + 0.2` da `0.30000000000000004`: los ordenadores guardan los decimales en binario y
redondean. Por lo mismo hay un `EPSILON` en `patience.ts`, un margen minúsculo para que ese error no cambie de humor a un
cliente.

### 8.2 TDD: rojo, verde, limpiar

1. **Rojo.** Escribes la prueba de algo que aún no existe y la ves fallar.
2. **Verde.** Escribes lo mínimo para que pase.
3. **Limpiar.** Mejoras el código con la prueba vigilando.

¿Por qué verla fallar? Porque **una prueba que nunca has visto fallar podría no estar probando nada**.

Escribirla antes también mejora el diseño: te obliga a pensar cómo se usará la pieza antes de construirla.

### 8.3 Qué merece la pena probar

Los **bordes**, que es donde viven los fallos. Mira qué valores le lanzan al reloj:

```ts
for (const dt of [0, -16, Number.NaN, Infinity, -Infinity]) {
  expect(clock.advance(dt)).toBe(0);
}
```

Y **comportamientos, no números de equilibrio**. «Un cliente enfadado puede irse» aguanta los cambios; «tarda 23.000 ms» se
rompe cada vez que ajustas la dificultad. Por eso las pruebas leen los valores de la configuración.

La paciencia de verdad, con 10 segundos de barra:

```
advance(3000)   → []                                    queda un 70 %: sigue tranquilo
advance(1000)   → [ calm → upset ]                      queda un 60 %: justo en el umbral
penalize(0.5)   → [ upset → angry ]                     queda un 10 %
advance(9999)   → [ depleted ]                          se va
```

### 8.4 Una prueba también puede estar mal

Que una prueba falle significa que **el código y la prueba no están de acuerdo**. Hay que averiguar quién tiene razón. En
la parte 15 verás un caso en el que se equivocaba la prueba.

> **Pruébalo.** Ejecuta `npm run test:watch` y rompe algo a propósito, como cambiar un `<` por un `<=` en `patience.ts`.
> Si nada se pone rojo, has encontrado un caso sin probar.

---

## 9. Playwright

### 9.1 Qué es

Un programa que abre un navegador **de verdad** y lo maneja: entra en páginas, toca, espera y hace fotos. Vitest prueba el
reglamento; Playwright, el partido.

```ts
test('el juego arranca con un lienzo de 1920×1080 y sin errores', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));   // *resumido*

  await page.goto('/?historia=0');
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveJSProperty('width', 1920);
  expect(errors).toEqual([]);
});
```

**La última línea vale oro:** cualquier error en la consola hace fallar la prueba, aunque a simple vista todo parezca bien.

### 9.2 `async` y `await`

El navegador es otro programa, y responde cuando puede. `await` significa «espera la respuesta antes de seguir». Olvidar un
`await` es el error más común al empezar: la prueba sigue corriendo y comprueba antes de tiempo.

### 9.3 Dos mundos separados

Este es el concepto que más cuesta. La prueba corre en **Node**; el juego, en el **navegador**. No comparten variables.

```ts
const day = await page.evaluate(() => window.__pansin.shop());
//                              └── esto se ejecuta DENTRO del navegador
```

`page.evaluate` manda la función **como texto** al navegador, la ejecuta allí y trae el resultado copiado. Por eso:

- Dentro no ves las variables de tu prueba. Se pasan aparte: `page.evaluate(fn, datos)`.
- Solo viajan datos simples: números, textos, listas y objetos; no un personaje de Phaser entero.

De ahí que el juego ofrezca `snapshot()`: una **foto en datos** de lo que está pasando.

### 9.4 El problema de los juegos: no hay botones

En una web normal, Playwright busca «el botón Comprar». En un juego todo es **un único lienzo**: para el navegador no hay
clientes ni panes, solo píxeles. La solución es `window.__pansin`, el mando a distancia que solo existe en desarrollo. Deja
abrir un microjuego concreto, adelantar el reloj y preguntar cómo va.

Aquí es donde **la arquitectura paga**. Como el tiempo es un dato, la prueba no espera 45 segundos de jefe: los adelanta.

### 9.5 Esperar bien

```ts
await page.waitForTimeout(2000);          // mal: ¿y si hoy tarda 2,1 segundos?
await expect.poll(kind).toBe('cutscene'); // bien: pregunta una y otra vez hasta que sea verdad
```

Una espera fija siempre es demasiado corta o demasiado larga. `expect.poll` sigue en cuanto se cumple, y solo falla al
agotar el plazo.

### 9.6 El test de contrato: una prueba para 29 juegos

Es la joya del proyecto (`tests/e2e/microgames.spec.ts`). Lee las carpetas y **crea las pruebas solo** *(resumido)*:

```ts
const ids = readdirSync('src/microgames', { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(`src/microgames/${entry.name}/index.ts`))
  .map((entry) => entry.name);

for (const id of ids) {
  for (const difficulty of [1, 2, 3]) {
    test(`${id}, dificultad ${difficulty} …`, async ({ page }) => { /* … */ });
  }
}
```

Un microjuego nuevo queda vigilado sin escribir nada más. De cada uno se comprueba:

| Comprobación | Cómo |
|---|---|
| Se puede perder | Se abre y no se toca nada |
| Se puede ganar | Juega el bot, con todos los productos y variantes |
| Es repetible | Se juega dos veces con la misma semilla y se compara |
| No se sale de su zona | Se hace una foto con el juego y otra sin él, y se comparan los píxeles de fuera |
| No deja restos | Se cuentan objetos, animaciones y escuchas antes y después |

La de los píxeles es muy ingeniosa: no hace falta saber **qué** dibuja cada juego, solo que lo de fuera no cambie.

El bot de hornear cabe en unas líneas, y juega como tú: mira cuál está dorada y la toca.

```ts
playToWin(bot) {
  const mouth = oven.pieces.findIndex((piece) => piece.state === 'golden');
  if (mouth < 0) return;
  const { centerX, centerY } = view.targets[mouth]!;
  const position = { x: centerX, y: centerY, pointerId: 1 };
  bot.pointerDown(position);
  bot.pointerUp(position);
}
```

**Lo que no garantiza:** el bot tiene reflejos perfectos. Que él gane demuestra que es **posible**, no que sea justo ni
divertido.

### 9.7 La configuración

```ts
webServer: {
  command: `npm run dev -- --port ${port} --strictPort`,
  url: baseURL,
  reuseExistingServer: false,
},
```

- **`webServer`** arranca el juego antes de las pruebas y lo apaga después.
- **`reuseExistingServer: false`** evita probar por accidente el código de otra rama que estuviera abierta.
- **`E2E_PORT`** da un puerto a cada batería, para poder lanzar dos a la vez.
- **`--use-angle=d3d11`** hace que pinte la tarjeta gráfica; sin ella, el lienzo iba a tirones y las pruebas agotaban el tiempo.

### 9.8 Comandos útiles

```bash
npx playwright test menu                   # solo los archivos con «menu» en el nombre
npx playwright test -g "hornear"           # solo las pruebas con ese texto
npx playwright test --headed               # viendo el navegador
npx playwright test --ui                   # con panel para ir paso a paso
npx playwright test --repeat-each=3 story  # repetir, para cazar fallos intermitentes
npx playwright test --shard=1/2            # la primera mitad
```

> **Pruébalo.** Ejecuta `npx playwright test -g "hornear" --headed --workers=1` y mira jugar al bot.
> Después abre las capturas de `tests/e2e/screenshots/`.

---

## 10. ESLint, Prettier y hooks: reglas que se cumplen solas

**Prettier** coloca el código: comillas, espacios, saltos de línea. No opina sobre si está bien. Su valor es que nadie
discute de estilo y que los cambios en git enseñan solo lo importante.

**ESLint** busca malas prácticas. Lo interesante es que aquí **hace cumplir la arquitectura**. Si en `src/core` escribes lo
que no debes, esto es lo que sale:

```
 1:1   error  'phaser' import is restricted… La lógica pura nunca importa Phaser
12:27  error  'Math.random' is restricted… Usa el RNG con semilla (src/core/rng.ts)
12:43  error  Unexpected use of 'Date'. La lógica no usa el tiempo real: usa el reloj simulado
```

Cada mensaje dice **qué hacer en su lugar**. Una regla en un documento se olvida; una que da error, no. Esto fue clave con
los agentes: no hacía falta confiar en que recordaran la norma.

Un **hook** es una acción automática ante un suceso. El del proyecto (`.claude/hooks/format.mjs`) pasa Prettier cada vez que
Claude edita un archivo.

> **Pruébalo.** Escribe `const x = Math.random();` en un archivo de `src/core` y ejecuta `npx eslint src/core`.

---

## 11. Sonido hecho con código

### 11.1 Qué es un sonido para el ordenador

Una lista larguísima de números entre −1 y 1: la posición del altavoz en cada instante. A 44.100 números por segundo, un
pedo de medio segundo son 22.050. Cada número es una **muestra**.

Un tono puro es una onda (`src/audio/layers.ts`):

```ts
for (let i = 0; i < out.length; i++) {
  phase += (2 * Math.PI * curveAt(layer.frequency, i / sr)) / sr;
  out[i] = Math.sin(phase);
}
```

Más frecuencia, más agudo. Aquí la frecuencia sale de una **curva**, así que puede subir o bajar mientras suena.

### 11.2 Tres formas de fabricarlo

| Técnica | Idea | Va bien para |
|---|---|---|
| **ZzFX** | Unos 20 mandos (frecuencia, subida, caída, ruido…) y sale un efecto | Monedas, «plop», interfaz |
| **Capas** | Sumar piezas: golpe + madera + aire + burbujas | Sonidos con cuerpo, como un portazo |
| **Garganta** | Simular el aire pasando por una boca, con su lengua y sus labios | Voces, quejidos, pedorretas |

Una pedorreta, en la garganta, es literalmente **abrir y cerrar los labios muchas veces por segundo**.

Las voces son balbuceos: se nota quién habla y con qué humor, sin grabar a nadie ni entender palabras.

### 11.3 Dos hilos

JavaScript hace una sola cosa a la vez. Calcular una voz tarda unas décimas de segundo, y mientras tanto no se pintaría
nada: un tirón. Por eso se calcula en un **worker**, otro hilo:

```ts
self.onmessage = ({ data }) => {
  const samples = renderLayers(data.sound, data.sampleRate);
  self.postMessage({ id: data.id, samples }, { transfer: [samples.buffer] });
};
```

Los hilos no comparten variables: se mandan mensajes. `transfer` **entrega** la memoria en vez de copiarla, que es más
rápido.

### 11.4 La mezcla

Lo fuerte que suena algo no es su pico, sino su **energía**: un chasquido tiene un pico altísimo y apenas se oye.
`loudness()` mide la energía del trozo más sonoro, y `mixGain()` iguala con eso las acciones. Cada sonido tiene un papel, y
manda lo que hace el jugador; las voces y la música se apartan.

### 11.5 Por qué no suena hasta que tocas

Los navegadores bloquean el sonido hasta que el usuario hace algo, para evitar webs ruidosas. De ahí la pantalla de «toca»
del principio y `audio.unlock()`.

> **Pruébalo.** Con `npm run dev`, abre `/mesa-sonidos.html` y `/mesa-voces.html` y compara variantes.

---

## 12. Imágenes: qué hace `comic.mjs`

Una imagen también es una lista de números: rojo, verde, azul y transparencia por cada píxel. **sharp** la abre, la recorta
y la guarda; el estilo se calcula número a número. Los pasos:

1. **Quitar el fondo.** Se parte de los bordes y se avanza por los píxeles de color parecido, como el cubo de pintura.
   «Parecido» se mide en **Lab**, un sistema de color más cercano a cómo vemos que el rojo-verde-azul.
2. **Dibujar el gesto.** Cejas, boca y rubor, **antes** del estilo, para que lleven la misma tinta.
3. **Colores planos.** Se agrupan los colores en unos pocos tonos. El método se llama *k-means*: elige unos centros, asigna
   cada píxel al más cercano, recoloca los centros en la media y repite, aquí 14 veces.
4. **Tinta.** Se desenfoca la imagen un poco y mucho, y se comparan. Donde la primera es más oscura que sus alrededores, hay
   una línea.
5. **Trama y grano.** Puntitos de imprenta en los tonos medios y textura de papel viejo, con semilla: siempre sale igual.

El **hueco blanco** del escritor venía del paso 1. El fondo encerrado dentro del dibujo no toca el borde, así que el cubo de
pintura no llega. La opción `huecos: true` de la ficha busca esas islas.

La ficha de la vaca, entera:

```js
export default {
  imagen: 'ref/objetos/escritor_caen_1.jpeg',
  recorte: [0.035, 0.08, 0.34, 0.41],   // qué trozo de la lámina
  huecos: true,
  ancho: 176,                           // en píxeles de juego
};
```

**La idea que te llevas:** separar la herramienta de sus datos. Un script y muchas fichas; si mejoras el script, regeneras
las imágenes.

> **Pruébalo.** Cambia `ancho` en la ficha y ejecuta
> `node tools/comic.mjs --objeto=jefe_escritor_vaca carpeta_de_prueba`. Así no pisas la imagen buena.

---

## 13. Guardado: desconfía de lo que viene de fuera

La partida se guarda como texto en `localStorage`, un pequeño almacén del navegador. Al leerla puede pasar de todo: que esté
a medias, que la hayan editado o que sea de una versión antigua.

**Aquí los tipos no ayudan**, porque se borraron al compilar. Hay que preguntar en marcha:

```ts
const isCount = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) >= 0;
```

- `unknown` significa «no sé qué es»: TypeScript no te deja usarlo sin comprobarlo. Su primo `any` te deja hacer lo que
  quieras, y por eso está prohibido en el proyecto.
- `value is number` es un **guardián**: si devuelve `true`, TypeScript ya lo trata como número.

**Migraciones.** La versión 1 no guardaba la pista de los enanos. En vez de invalidar las partidas viejas, se actualizan:

```ts
migrations: { 1: (old) => ({ ...old, clue: false }) },   // de la 1 a la 2
```

Cuando haya versión 3, se añade el paso de la 2 a la 3, y una partida de la 1 recorre los dos.

**Y si está rota,** se guarda una copia, se avisa y se empieza de cero. Si viene de una versión **más nueva**, no se toca.
La regla de fondo: *el juego nunca se rompe por un guardado, y nunca destruye lo que no entiende*.

> **Pruébalo.** En el navegador, pulsa F12 → Aplicación → Almacenamiento local. Cambia `pansin.save` por `hola`, recarga y
> mira qué ocurre. Hazlo con una partida que no te importe perder.

---

## 14. Git: varios a la vez sin pisarse

**Commit:** una foto del proyecto con un mensaje. **Rama:** una etiqueta que apunta a un commit y avanza contigo. Crear una
rama es instantáneo porque no copia nada.

```
main      A───B───────────E       E es una fusión: tiene dos padres
               \         /
hornear         C───D───┘
```

**El camino de un cambio:**

| Lugar | Comando para avanzar |
|---|---|
| Tus archivos | `git add` ↓ |
| La zona de preparación | `git commit` ↓ |
| Tu historial, en tu ordenador | `git push` ↓ |
| GitHub | |

Por eso un commit **no está a salvo de un disco roto** hasta que haces push.

**Worktree.** Normalmente tienes una carpeta y una rama a la vista. Un *worktree* es otra carpeta con otra rama, y las dos
comparten historial:

```bash
git worktree add .worktrees/hornear -b agente/microgame/hornear
```

Así cada agente tenía su mesa de trabajo. Al acabar se quita la carpeta y, ya fusionada, la rama.

**Por qué casi no hubo conflictos.** Un conflicto ocurre cuando dos ramas cambian las mismas líneas. Con una carpeta por
microjuego y una sola línea en el registro, apenas se tocaban. **No fue mérito de git, sino de cómo está partido el código.**

**Borrar una rama con `-d` o con `-D`.** La minúscula se niega si hay trabajo sin fusionar. La mayúscula no pregunta.

> **Pruébalo.** `git log --oneline --graph -30` dibuja las ramas y fusiones del proyecto.

---

## 15. Tres errores reales y lo que enseñan

### 15.1 La prueba que se quedó antigua

**Qué pasó.** Al igualar las voces a ×1, dos pruebas de la persiana fallaron: esperaban estar en el jefe y seguían en su
presentación.

**La causa.** El juego espera lo que sea **más largo**, leer la frase o decirla. La prueba solo contaba con leerla. Mientras
la voz duraba menos que la lectura, coincidía por casualidad.

```ts
// antes
const talkMs = readingMs(enter);
// después: la misma cuenta que hace el juego
const talkMs = readingMs(enter, speechSound('alcalde', enter, 'tranquilo').totalS * 1000);
```

**Lección.** Una prueba puede acertar por suerte. Al fallar, pregunta primero **quién tiene razón**; no cambies números hasta
que se ponga verde.

### 15.2 La prueba que falla a veces

**Qué pasó.** En la última batería fallaron dos pruebas de la historia. Repetidas tres veces cada una con el equipo libre,
pasaron las seis.

**La causa más probable.** Había varios navegadores compitiendo por el procesador. No es una certeza: es lo que mejor encaja
con lo que vimos.

**Lección.** Estas pruebas se llaman *flaky*. Lo peligroso es acostumbrarse a repetir hasta que pase, porque un día el fallo
será de verdad. Si vuelve, hay que quitarle a la prueba su dependencia del tiempo real.

### 15.3 Lo que no estaba escrito

**Qué pasó.** Se propusieron 13 microjuegos sueltos para los jefes, cuando lo acordado era un juego largo por jefe.

**La causa.** El acuerdo se había hablado, pero no estaba en el GDD.

**Lección.** Para un agente, y para ti dentro de tres meses, **lo que no está escrito no existe**.

---

## 16. Para seguir

### Ejercicios, de menos a más

1. **Cambia un texto** en `src/i18n/es.ts` y encuéntralo jugando.
2. **Arregla el hueco de tipos** de la parte 3.7: añade `speed?: number` a `HarnessOptions`.
3. **Escribe una prueba** para `money()`: ¿qué sale con 0? ¿Y con un número negativo? Decide primero qué debería salir.
4. **Añade una variante** a un microjuego sencillo, con su prueba antes.
5. **Haz un microjuego entero.** Copia `src/microgames/_plantilla/`, lee su README y consigue que pase el test de contrato.
   Es el mejor ejercicio: recorre casi toda esta guía.
6. **Investiga los 60 MB.** Abre F12 → Red, recarga la versión final y mira qué se descarga antes de poder jugar.

### Orden recomendado para leer el código

1. `src/core/rng.ts` y `src/core/clock.ts`: cortos y completos.
2. `src/core/patience.ts` con su prueba al lado.
3. `src/microgames/types.ts`: el contrato.
4. `src/microgames/hornear/`: primero `logic.ts`, luego `index.ts` y al final `view.ts`.
5. `src/scenes/MicrogameScene.ts`: quien lo lanza todo.
6. `src/main.ts`: cómo se enchufan las piezas al arrancar.

### Glosario

| Palabra | Significado |
|---|---|
| **Bot** | Jugador automático que usa la misma entrada que tú |
| **Bus de eventos** | Tablón donde unas piezas anuncian cosas y otras escuchan |
| **Compilar** | Traducir y comprobar el código antes de ejecutarlo |
| **Contrato** | Lo que una pieza promete ofrecer; aquí, una interfaz |
| **Determinista** | Con los mismos datos, siempre el mismo resultado |
| **e2e** | *End to end*: prueba del juego entero, como lo vería un jugador |
| **Flaky** | Prueba que a veces pasa y a veces no, sin cambiar el código |
| **Fotograma** | Cada imagen que se pinta; unas 60 por segundo |
| **Fuga** | Algo que se crea y nunca se limpia |
| **Función pura** | Solo depende de lo que recibe y no cambia nada de fuera |
| **Genérico** | Tipo con un hueco que se rellena al usarlo |
| **Hook** | Acción automática ante un suceso |
| **Inyección de dependencias** | Dar a una pieza lo que necesita en vez de que lo busque |
| **Migración** | Convertir datos viejos al formato nuevo |
| **Promesa** | Un valor que llegará más tarde |
| **Refactorizar** | Mejorar el código sin cambiar lo que hace |
| **Semilla** | Valor inicial que hace repetible el azar |
| **Sprite** | Imagen de un personaje u objeto |
| **Tween** | Animación de un valor a otro, suavizada |
| **Worker** | Otro hilo que calcula sin parar el juego |
| **Worktree** | Otra carpeta de trabajo del mismo repositorio |

### Documentación oficial

- TypeScript: <https://www.typescriptlang.org/docs/handbook/>
- Vite: <https://vite.dev/guide/>
- Phaser: <https://docs.phaser.io/>
- Vitest: <https://vitest.dev/guide/>
- Playwright: <https://playwright.dev/docs/intro>
- Git, en español: <https://git-scm.com/book/es/v2>

### Si solo te llevas cinco ideas

1. **Separa decidir de pintar.** Casi todo lo bueno del proyecto sale de ahí.
2. **Convierte en datos el tiempo, el azar y la entrada.** Lo que controlas, lo puedes probar.
3. **Haz que lo incorrecto no se pueda escribir.** Mejor un tipo o una regla automática que un aviso en un documento.
4. **Un buen contrato permite trabajar en paralelo,** con agentes o con personas.
5. **Las pruebas dicen que funciona; jugar dice si merece la pena.**
