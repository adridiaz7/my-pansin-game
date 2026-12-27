# Especificaciones técnicas — Pansín

> Fuente de verdad **técnica** del proyecto. Todo agente que escriba código la lee antes de empezar.
> El diseño del juego (minijuegos, progresión, rejugabilidad) vive en `docs/GDD.md`.
> El estilo visual y sonoro vive en `docs/GUIA-ARTE.md`.
> Si algo de este documento choca con una petición, se pregunta antes de improvisar.

---

## 1. Resumen

Juego de navegador 2D con estilo de cómic retro, para ordenador y móvil en horizontal. El jugador atiende una panadería
sin moverse: gestiona una cola de clientes con paciencia limitada y prepara cada producto superando
uno o varios microjuegos cortos encadenados.
Objetivos técnicos: carga rápida, 60 fps y código modular para que varios agentes trabajen en paralelo
sin pisarse.

Proyecto personal y no comercial. Se priorizan herramientas gratuitas.

---

## 2. Tecnologías

| Área | Elección | Notas |
|---|---|---|
| Lenguaje | **TypeScript 6.0.3** (modo `strict`) | Los contratos entre módulos se expresan como tipos. No se sube a la 7 hasta que `typescript-eslint` la admita. |
| Motor | **Phaser 4.3.0** (versión fijada en `package.json`) | Escenas, tweens, partículas, audio y entrada. |
| Empaquetado / servidor de desarrollo | **Vite** | Recarga instantánea y build estático. |
| Entorno | **Node.js 24** + **npm** | Ya instalado. |
| Tests unitarios (TDD) | **Vitest** | Lógica pura: `src/core` y la lógica de cada microjuego. Ver §10. |
| Tests en navegador | **Playwright** (Chromium) | Test de contrato de microjuegos, bot de juego, pruebas de humo y capturas. Ver §10. |
| Calidad de código | **ESLint** + **Prettier** | Se ejecutan antes de cada commit. |
| Control de versiones | **git** | Una rama/worktree por tarea de agente. |
| Procesado de imágenes | **sharp** + `tools/comic.mjs` | Imagen IA → sprites de cómic retro, uno por estado. |
| Generación de imágenes | **Leonardo AI** (gratis) / **Fooocus** local (GTX 1060 6 GB) | Prompts en `docs/GUIA-ARTE.md`. |
| Edición de imágenes | **Krita** o **GIMP** | Retoques puntuales e interfaz. |
| Efectos de sonido | **ZzFX** (procedural, en código), **jsfxr** / **ChipTone**, bibliotecas CC0 | Ver §8. |
| Música | **BeepBox** / **JummBox**, FreePD, Incompetech | Ver §8. |
| Edición de audio | **Audacity** | Limpieza y normalizado de grabaciones. |
| Tipografía | Fuente de aire de cómic de Google Fonts (pendiente de elegir) | Licencia OFL. |

---

## 3. Plataforma y rendimiento

- **Navegadores:** Chrome, Edge, Firefox y Safari en escritorio; Chrome (Android) y Safari (iOS) en móvil. Siempre las últimas versiones.
- **Dispositivos:** ordenador y móvil o tablet **en horizontal**. En vertical se muestra un aviso para girar el dispositivo.
- **Resolución:** las medidas del juego son **960×540** y se dibuja al doble, a **1920×1080**.
  - Todo el código, los microjuegos y este documento hablan en **píxeles de juego** (960×540). La cámara amplía ×2.
  - El lienzo se ajusta a la pantalla con **escalado suave** y ocupa el máximo posible, sin exigir factores enteros.
- **Proporción de pantalla:**
  - Todo lo jugable y la interfaz van en una **zona segura de 16:9** (960×540).
  - En pantallas más anchas (móviles de 19,5–20:9), el escenario se **extiende por los lados** con decorado de fondo, sin franjas negras, hasta **1200×540**. A partir de ahí (ultrapanorámicas), franjas laterales del color del fondo.
  - En pantallas más altas (tablets 4:3), franjas arriba y abajo decoradas con el color del fondo.
- **Pantalla completa:** API Fullscreen donde exista (escritorio y Android). En iOS, como PWA ("Añadir a pantalla de inicio"), con un `manifest.webmanifest`.
- **Dibujo nítido:** `pixelArt: false` en Phaser. Los sprites se guardan al **doble** de su tamaño en el juego y no se amplían por encima de su tamaño real.
- **Táctil:** `touch-action: none` en el lienzo, sin zoom por doble toque y con multitáctil activado (al menos 2 punteros).
- **Tamaños mínimos:** elementos tocables de 80×80 px de juego como mínimo; texto de 10 px de juego como mínimo.
- **Rendimiento:** 60 fps estables (también en un móvil de gama media) y carga inicial por debajo de 15 MB.
- **Audio:** se desbloquea con la primera interacción del usuario (restricción de los navegadores).

### 3.1 Entrada

- **Regla general:** todo se juega con **puntero** (ratón o toque).
- **Acción de botón:** algunos microjuegos usan además una acción "pulsar o machacar".
  - En PC, la acción se lanza con la tecla **Espacio**.
  - En pantallas táctiles, con un **botón de acción en pantalla**, siempre igual y siempre en el mismo lugar (abajo a la derecha, 96×96 px de juego). Solo aparece en los microjuegos que lo declaran.
- **Dirección con el teclado:** en PC, **← →** o **A y D** dan una dirección (izquierda, derecha o nada). Es una **comodidad opcional**: el microjuego que la use tiene que poder jugarse igual con el puntero. Si se pulsan dos teclas, manda la última.
- **Abstracción:** los microjuegos **nunca leen teclas ni eventos del navegador directamente**. Usan el gestor de entrada (`src/core/input.ts` para los tipos, `src/ui/InputManager.ts` para la implementación), que emite acciones abstractas: `pointerDown`, `pointerMove`, `pointerUp`, `steer`, `action`.
- **Detección:** si el dispositivo es táctil, se usa `matchMedia('(pointer: coarse)')`. En dispositivos híbridos, el botón aparece al detectar el primer toque.

### 3.2 Distribución de la pantalla

Medidas en píxeles de juego, dentro de la zona segura de 960×540:

| Elemento | Normal | Hora punta |
|---|---|---|
| Reputación | Rollo de papel, rotulado, en la esquina superior izquierda | Igual |
| Borde superior del mostrador | y = 120 | y = 160 |
| Zona del microjuego (`ctx.area`) sin botón | x 16, y 136, 928×388 | x 16, y 176, 928×348 |
| Zona del microjuego (`ctx.area`) con botón | x 16, y 136, 816×388 | x 16, y 176, 816×348 |
| Botón de acción | x 848, y 428, 96×96 | Igual |

- La zona del microjuego **se fija al empezar** y no cambia hasta que termina, aunque empiece una hora punta.
- Los microjuegos se adaptan a `ctx.area`: no dan por hecho un tamaño concreto.
- **Pansín** aparece en la columna del botón, encima de él. En los microjuegos sin botón se asoma entre la cola. Nunca tapa `ctx.area`.
- El orden de llegada va de izquierda a derecha, con el cliente atendido a la izquierda. Solo se puede tocar a los clientes de la primera fila.

---

## 4. Arquitectura

### 4.1 Principio: lógica separada de la presentación

- `src/core/` contiene **lógica pura en TypeScript, sin Phaser**: reloj de juego, cola de clientes, paciencia, puntuación, generación aleatoria con semilla y progresión. Es testeable con Vitest y la pueden tocar agentes sin saber nada de gráficos.
- `src/scenes/` y `src/microgames/` **pintan y reproducen sonido**. Leen el estado de `core` y le envían eventos.

### 4.2 Escenas

| Escena | Responsabilidad |
|---|---|
| `BootScene` | Configuración mínima y carga de la pantalla de carga. |
| `PreloadScene` | Carga los assets comunes y muestra el progreso. |
| `MenuScene` | Menú principal. |
| `ShopScene` | Bucle principal: mostrador, cola de clientes y gestión del tiempo. |
| `MicrogameScene` | Contenedor que lanza un microjuego encima de `ShopScene` y devuelve el resultado. |
| `ResultsScene` | Resumen de la jornada. |

### 4.3 Comunicación

- Bus de eventos tipado (`src/core/events.ts`). Nada de variables globales compartidas.
- **Reloj simulado (`src/core/clock.ts`):** el core nunca consulta la hora real (`Date.now()`, `performance.now()`, `setTimeout`).
  - El tiempo le llega como entrada: en cada fotograma, la presentación llama a `clock.advance(dtMs)` y el core actualiza paciencia, horno, eventos, etc.
  - En los tests se puede "avanzar 30 s" al instante y comprobar el resultado.
  - Admite **escala de tiempo**: cámara lenta (Dios del Pan) o aceleración, sin que cada sistema tenga que saberlo.
  - Se puede **pausar** (menú de pausa, pestaña oculta) sin que la paciencia siga bajando por detrás.
- Toda la aleatoriedad pasa por un RNG con semilla (`src/core/rng.ts`) para que una partida se pueda reproducir (útil para depurar y para retos diarios).

### 4.4 Persistencia (guardado)

- **Sin base de datos ni servidor.** Todo se guarda en el navegador con `localStorage`. El juego es de un solo jugador y los datos ocupan unos pocos KB.
- **Qué se guarda y dónde:**

| Clave | Contenido | Cuándo se escribe |
|---|---|---|
| `pansin.save` | Partida del modo historia: día actual (del 1 al 7; 8 = historia terminada), bote, reputación, mejoras compradas, desbloqueos, semilla de la partida | Al **terminar cada día** (autoguardado) |
| `pansin.records` | Récords del modo infinito y mejores resultados por día | Al terminar una partida o un día |
| `pansin.settings` | Volúmenes (música, efectos, voces), idioma, opciones de accesibilidad | Al cambiar un ajuste |

- **Granularidad:** no se guarda a mitad de un día. Un día dura 5–8 minutos; si se cierra el juego a medias, al volver se repite ese día desde el principio.
- **Formato versionado:** cada objeto guardado lleva `version: number`.
  - Al cargar, una cadena de **migraciones** (`v1 → v2 → …`) actualiza los guardados antiguos.
  - Un guardado de una versión futura (un entero mayor que la actual) no se toca ni se sobrescribe. Una versión imposible (0, negativa o con decimales) se trata como un guardado dañado.
- **Robustez:**
  - Si el JSON está corrupto o no pasa la validación, se guarda una copia en `pansin.save.backup`, se avisa al jugador con un mensaje corto y se empieza partida nueva. Cada clave tiene su propia copia (`<clave>.backup`). **El juego nunca se rompe por un guardado.**
  - Si `localStorage` no está disponible (modo privado o almacenamiento lleno), el juego funciona igual, sin guardar, y lo indica.
- **Arquitectura:**
  - `src/core/save.ts`: serialización, validación y migraciones. Es lógica pura y se escribe con TDD.
  - `src/platform/storage.ts`: adaptador sobre `localStorage` con la interfaz `Storage` (`get`, `set`, `remove`). Los tests usan una versión en memoria.
- **Limitaciones conocidas:**
  - El progreso es **por navegador y dispositivo**: el del PC y el del móvil son independientes.
  - Safari en iOS puede borrar los datos de una web tras 7 días sin visitarla. Si el juego se instala como PWA (pantalla de inicio), no ocurre. Además se pide `navigator.storage.persist()` donde exista.
- **Más adelante (fuera de alcance por ahora):**
  - Exportar e importar la partida como texto, para pasarla de un dispositivo a otro.
  - Récords compartidos con amigos o reto diario, con un backend gratuito (Supabase o Firebase).

---

## 5. Estructura de carpetas

```
pansin-game/
├─ docs/                  Documentación (este archivo, GDD, guía de arte)
├─ ref/                   Imágenes originales generadas por IA (no se usan en el juego)
├─ assets/
│  ├─ sprites/            Sprites procesados (salida de tools/comic.mjs)
│  ├─ backgrounds/        Fondos
│  ├─ ui/                 Interfaz
│  ├─ audio/sfx/          Efectos
│  ├─ audio/music/        Música
│  └─ fonts/
├─ src/
│  ├─ main.ts             Arranque de Phaser
│  ├─ config.ts           Constantes globales (resolución, colores de interfaz, tiempos)
│  ├─ core/               Lógica pura (sin Phaser); cada módulo con su *.test.ts al lado
│  ├─ scenes/             Escenas
│  ├─ microgames/
│  │  ├─ registry.ts      Registro de microjuegos disponibles
│  │  ├─ _plantilla/      Microjuego de ejemplo de referencia (ver §6.1); se copia para crear uno nuevo
│  │  ├─ types.ts         Contrato de microjuego (§6)
│  │  └─ <id>/            Un microjuego por carpeta:
│  │     ├─ logic.ts        Reglas puras (sin Phaser)
│  │     ├─ logic.test.ts   Tests unitarios (TDD)
│  │     ├─ view.ts         Dibujo, animación y sonido con Phaser
│  │     ├─ index.ts        Definición que une lógica y vista (cumple el contrato)
│  │     ├─ assets/         Assets propios
│  │     └─ README.md
│  ├─ platform/           Adaptadores al navegador (almacenamiento, pantalla completa, orientación)
│  ├─ ui/                 Componentes reutilizables (barra de paciencia, temporizador, bocadillos)
│  └─ audio/              Gestor de audio y sonidos ZzFX
├─ tests/
│  ├─ e2e/                Tests de Playwright (contrato de microjuegos, bot, humo)
│  └─ unit/               Tests de Vitest que leen archivos del disco (p. ej., los sprites reales)
├─ tools/                 Scripts de imágenes (comic.mjs) y fichas de los personajes
├─ CREDITOS.md            Autor y licencia de cada asset externo
└─ package.json
```

---

## 6. Contrato de microjuego

Todo microjuego cumple esta interfaz (`src/microgames/types.ts`):

```ts
export type MicrogameResult = { success: boolean; score: number; timeLeftMs: number };

interface BaseDefinition {
  id: string;                    // 'hornear', 'amasar'… (igual que su carpeta)
  name: string;                  // nombre visible
  instruction: string;           // 1–3 palabras en pantalla: "¡SÁCALO!", "¡AMASA!"
  usesActionButton: boolean;     // true = usa la acción "pulsar/machacar" (Espacio o botón táctil)
  variants: number;              // cuántas variantes tiene (al menos 2)
  sounds: readonly string[];     // sonidos que pide con ctx.playSound; vacío si no usa ninguno
  baseDurationMs: number;        // duración a dificultad 1
  isBoss?: boolean;              // microjuego de pedido especial de fin de jornada (más largo)
  bpm?: number;                  // si va al ritmo de la música
  preload(scene: Phaser.Scene): void;      // carga sus propios assets
}

/** Un paso de una receta. */
export interface StepDefinition extends BaseDefinition {
  kind: 'step';
  products: readonly ProductId[]; // productos que sabe preparar: 'barra', 'tarta'…
  create(ctx: StepContext): MicrogameInstance;
}

/** Un imprevisto (GDD §6.7): sale en cualquier pedido y no sabe cuál es. */
export interface IncidentDefinition extends BaseDefinition {
  kind: 'incident';
  create(ctx: MicrogameContext): MicrogameInstance;
}

export type MicrogameDefinition = StepDefinition | IncidentDefinition;

export interface MicrogameContext {
  scene: Phaser.Scene;
  difficulty: 1 | 2 | 3;         // más velocidad, menos margen, más distracciones
  speed: number;                 // multiplicador global de tempo (sube durante la jornada)
  rng: Rng;                      // RNG con semilla: nada de Math.random()
  input: InputSource;            // acciones abstractas: pointerDown/Move/Up y action
  area: Phaser.Geom.Rectangle;   // zona de pantalla asignada al microjuego (el resto muestra la tienda)
  variant: number;               // variante sorteada (dirección, obstáculos, aspecto…)
  durationMs: number;
  playSound(name: string): void; // uno de los declarados en `sounds`; no se oye hasta la T1.13
  holdSound(name: string): HeldSound; // suena sin parar hasta `stop()` o el final; `setRate` cambia el tono
}

export interface StepContext extends MicrogameContext {
  product: ProductId;            // qué se está preparando; siempre uno de los declarados en `products`
}

export interface MicrogameInstance {
  start(): void;
  update(dtMs: number): void;
  /** Se resuelve una sola vez, al acertar, fallar o agotar el tiempo. */
  result: Promise<MicrogameResult>;
  destroy(): void;               // limpia todo lo que creó (objetos, tweens, sonidos, eventos)
  /** Solo para tests: estrategia del bot para ganar, usando la misma entrada abstracta que el jugador. */
  testHooks: {
    playToWin(input: SimulatedInput): void;
  };
}
```

**La velocidad sube durante la jornada** hasta `TEMPO.maxSpeed`, y el test de contrato comprueba que el bot gana también a ese ritmo. Si acelerar un microjuego solo le quita tiempo y deja de ser posible, declara su propio tope con `maxSpeed`.

**Reglas para quien implemente un microjuego:**
1. Solo se toca `src/microgames/<id>/`. Los cambios en archivos compartidos se piden aparte.
2. Se registra en `registry.ts` con una sola línea.
3. Debe poder jugarse aislado en una página de prueba (`?microgame=<id>&difficulty=2`).
4. `README.md` en su carpeta: qué hace, controles, cómo escalan las dificultades y assets usados.
5. Sin `Math.random()` (se usa `ctx.rng`) y sin temporizadores fuera del reloj de Phaser.
6. Solo se dibuja dentro de `ctx.area`. El cliente y la cola tienen que seguir visibles fuera de esa zona.
7. Se juega por completo con puntero; si además usa la acción de botón, se declara `usesActionButton: true`.
8. Tiene al menos 2 variantes y 3 niveles de dificultad, descritos en su `README.md`.
9. Separa **lógica** (`logic.ts`, sin Phaser y escrita con TDD) y **vista** (`view.ts`). Toda regla con números ("el pan se quema a los 4 s") vive en la lógica.
10. Implementa `testHooks.playToWin` y pasa el test de contrato (§10.3) en las 3 dificultades y con todos sus productos.
11. **No conoce las recetas:** sabe qué producto prepara, pero no qué paso va antes o después. Un imprevisto ni siquiera sabe el producto.
12. Declara sus sonidos en `sounds` y los pide con `ctx.playSound`. Nunca usa el audio de Phaser directamente.

**Productos y recetas** (GDD §6.5):
- Una receta es un **dato**, no código: la lista ordenada de microjuegos de un producto (`barra: ['amasar', 'hornear']`). Vive en `src/core/recipes.ts`, junto al tipo `ProductId`.
- El core lleva la cuenta de por qué paso va el pedido y qué se repite al fallar. La tienda lanza el microjuego que toca.
- Entre pasos de un mismo producto no se muestra la pantalla de resultado completa, para no cortar el ritmo.
- Un test comprueba que cada paso de cada receta existe en el registro y declara ese producto en `products`. Lo que falte se anota en `PENDING`, en ese mismo test, y la tienda no ofrece el producto mientras tanto.

**Imprevistos** (GDD §6.7):
- Cuándo sale cada uno lo decide `src/core/incidents.ts`, con un flujo de azar propio: añadir o quitar imprevistos no cambia qué clientes vienen.
- La tienda del core los entrega como un intento más (`attempt.incident`), pero ni avanzan la receta ni cuentan como fallo. La propina y la paciencia que cuestan están en `src/config.ts`.
- El pedido guiado de la historia no tiene imprevistos.
- Para probarlos: `?imprevistos=todos` pone uno en cada pedido e `?imprevistos=0` los quita.

### 6.1 Microjuego plantilla

El esqueleto incluye un microjuego de ejemplo, **"¡Dorado!"**: un pan se va tostando y hay que tocarlo cuando está dorado. Si se toca antes, está crudo; si se toca tarde, se quema.
Es deliberadamente sencillo. Su función es ser **la referencia que se copia**, no un microjuego del juego final.

- Vive en `src/microgames/_plantilla/` y está registrado solo en el modo de desarrollo, no en el sorteo de la tienda.
- Muestra **todas** las reglas del contrato funcionando:
  - lógica y vista separadas, con `logic.test.ts` escrito con TDD;
  - uso de `ctx.rng`, `ctx.input`, `ctx.area`, `ctx.product`, `ctx.variant`, `ctx.difficulty` y `ctx.playSound`;
  - 2 productos (pan de molde y baguette), 2 variantes (tueste constante o de golpe) y 3 dificultades;
  - `testHooks.playToWin`;
  - limpieza completa en `destroy()`;
  - un `README.md` modelo.
- Pasa el test de contrato y el bot. Si la plantilla falla, el resto de microjuegos no tiene una referencia fiable.
- **Para crear un microjuego nuevo:** copiar la carpeta, renombrarla con el `id`, sustituir lógica, vista y assets, y registrarlo en `registry.ts`. Cualquier mejora del contrato se refleja primero en la plantilla.

---

## 7. Pipeline de arte

Detalle y prompts en `docs/GUIA-ARTE.md`. Resumen técnico:

1. La imagen IA se guarda en `ref/<tipo>/<nombre>` y se le crea una ficha en `tools/personajes/<nombre>.mjs`.
2. `node tools/comic.mjs <nombre>` genera sus sprites en `assets/sprites` (GUIA-ARTE §4.1).
3. Revisión visual con la hoja de contacto y retoque manual solo si hace falta.

| Tipo | En el juego | En el archivo |
|---|---|---|
| Personajes | 104 px de alto, de cintura para arriba (el hueco entre la reputación y el mostrador, §3.2), más 4 px de margen para el contorno | 264×216, con 8 px de margen arriba y a los lados |
| Objetos | 32–64 px | El doble (pendiente de implementar) |
| Pared de la tienda | 1200×160, con las extensiones laterales | 2400×320, en `.webp` |
| Mostrador | 1200×420, con las extensiones laterales | 2400×840, en `.webp` (pendiente de generar) |

- **Estados de los clientes:** `tranquilo`, `alterado` y `enfadado`, a partir de **una sola imagen** de IA por cliente (la tranquila).
  - El script dibuja cejas, boca y enrojecimiento y guarda un sprite por estado. El juego cambia de sprite y añade sudor, temblor y humo (GUIA-ARTE §4.2).
  - El código de los efectos es común. Cada cliente aporta solo **datos**: sus sprites y las posiciones de las orejas y la gota.

- **Nombres de archivo:** `snake_case`, sin tildes ni espacios. Ejemplo: `abuela_enfadado.png`.
- **Animación:** preferentemente por código (tweens: respiración, rebote, temblor y tinte). Spritesheets solo cuando haga falta.
- **Atlas:** los sprites se agrupan en *texture atlases* cuando haya suficientes (pendiente de herramienta).

---

## 8. Audio

- **Motor:** sistema de sonido de Phaser (Web Audio).
- **Formatos:** `.ogg` con `.mp3` de respaldo.
- **Efectos procedurales:** ZzFX en `src/audio/sfx.ts`. Es la opción preferida para la interfaz y los microjuegos.
- **Variación:** los efectos repetitivos se reproducen con una pequeña variación aleatoria de tono (vía `rng`).
- **Voces de clientes:** balbuceo procedural (sílabas o pitidos) con tono y velocidad propios de cada tipo de cliente.
- **Licencias:** preferentemente CC0. Todo asset CC-BY u otra licencia se anota en `CREDITOS.md` en el mismo commit en que se añade.
- **Volúmenes:** música, efectos y voces en canales separados con su propio volumen.

---

## 9. Convenciones de código

- **Identificadores** (variables, funciones, archivos de código) en **inglés**; **comentarios y documentación** en **español**.
- **Textos visibles del juego** en `src/i18n/es.ts`, nunca escritos a mano dentro de la lógica.
- Sin `any`; tipos explícitos en las interfaces públicas.
- Constantes de diseño (tiempos, velocidades, paciencia) en `src/config.ts` o en el propio microjuego, nunca como números mágicos sueltos.
- **Commits:** mensajes cortos en español con prefijo (`feat:`, `fix:`, `art:`, `audio:`, `docs:`, `chore:`).

---

## 10. Estrategia de tests

**Principio:** TDD donde hay reglas, tests automáticos donde hay riesgo de fallo y pruebas de juego donde está la diversión.
Los tests son además el mecanismo para **verificar el trabajo de los agentes** sin revisar cada línea de código.

| Capa | Qué se prueba | Herramienta | Enfoque |
|---|---|---|---|
| `src/core` | Paciencia, reputación, dinero y bote, reglas de cada cliente, cola elegible, eventos, finales, RNG, guardado y migraciones | Vitest | **TDD estricto** |
| Lógica de microjuegos (`logic.ts`) | Reglas de acierto y fallo, tiempos, variantes y dificultades | Vitest | **TDD estricto** |
| Contrato de microjuegos | Que todos los del registro cumplen el contrato | Playwright | Test genérico, escrito una vez |
| Bot de juego | Que cada microjuego se puede ganar y perder de verdad | Playwright | Automático sobre el registro |
| Pruebas de humo | Que el juego arranca y una jornada corta se completa sin errores | Playwright | Pocas y estables |
| Interfaz, animación, arte, "feel" | Que se lee bien y es divertido | Partidas de prueba | **Sin tests automáticos** |

### 10.1 TDD (lógica pura)
- Ciclo **rojo → verde → refactorizar**: primero se escribe el test que falla, después el código mínimo que lo hace pasar y por último se limpia.
- Cada regla del GDD con números o casos límite tiene al menos un test con nombre descriptivo en español. Ejemplo: `"el pirata enfadado roba del bote y no baja la reputación"`.
- Los tests usan **RNG con semilla fija** y **reloj simulado**: nada depende del tiempo real ni del azar.
- Los valores ajustables (paciencia, umbrales, precios) se leen de la configuración. Los tests comprueban **comportamientos**, no números concretos que van a cambiar al equilibrar el juego.

### 10.2 Separación lógica / vista
- `logic.ts` decide (estado, acierto o fallo, tiempo) y no conoce Phaser.
- `view.ts` pinta y suena según el estado de la lógica, y le traslada la entrada.
- Si una regla solo se puede probar abriendo el navegador, probablemente está en el sitio equivocado.

### 10.3 Test de contrato (todos los microjuegos)
Se ejecuta sobre **cada microjuego del registro** y en **cada dificultad (1, 2 y 3)** y con **cada producto que declara** (los imprevistos, sin producto), con varias semillas. Comprueba que:
1. Carga sus assets y se crea sin errores en la consola.
2. `result` se resuelve **exactamente una vez**:
   - sin entrada, acaba en fallo por tiempo;
   - con `playToWin`, acaba en acierto.
3. Termina dentro de `durationMs` más un margen. Nunca se queda colgado.
4. No dibuja fuera de `ctx.area`.
5. Tras `destroy()` no quedan objetos, tweens, temporizadores, sonidos ni listeners vivos.
6. Con la misma semilla y la misma entrada, el resultado es idéntico (determinismo).
7. Solo pide sonidos que ha declarado.

### 10.4 Bot y entrada simulada
- `SimulatedInput` implementa la misma interfaz que el gestor de entrada real (`pointerDown/Move/Up`, `action`). El bot juega **por el mismo camino que el jugador**: no hay atajos tipo "forzar victoria".
- El bot también puede jugar una **jornada corta completa**, eligiendo clientes y resolviendo microjuegos. Sirve como prueba de humo y, más adelante, para **simular cientos de partidas** y equilibrar la dificultad y los finales.

### 10.5 Capturas de pantalla
- Las pruebas de Playwright guardan capturas de cada microjuego (inicio, acierto, fallo) en `tests/e2e/screenshots/` para **revisarlas a ojo** (personas o agentes).
- **No** se comparan píxel a píxel: se rompen con cada retoque de arte.

### 10.6 Cuándo se ejecutan
- `npm test`: Vitest. Es rápido y se lanza en cada cambio.
- `npm run test:e2e`: Playwright. Se lanza antes de integrar una rama.
- Ambos tienen que pasar para considerar terminada una tarea (§11).

---

## 11. Trabajo con agentes

### 11.1 Equipo

Definiciones en `.claude/agents/`. Orquesta la **sesión principal** (Opus) junto con el autor; los agentes no hablan entre sí, se coordinan a través de los archivos.

| Agente | Función | Carpetas propias | Modelo | Paralelo |
|---|---|---|---|---|
| `game-designer` | Equilibrio y reglas; propuestas al GDD | `docs/GDD.md`, `src/config.ts` | Sonnet | No |
| `core-dev` | Lógica pura con TDD | `src/core/` | Sonnet | No |
| `microgame-dev` | Un microjuego a partir de la plantilla | `src/microgames/<id>/` (+1 línea en `registry.ts`) | Sonnet | **Sí** |
| `presentation-dev` | Escenas, interfaz, jugo, entrada, plataforma, infraestructura de tests en navegador | `src/scenes/`, `src/ui/`, `src/platform/`, motor de `src/audio/`, `tests/e2e/` | Sonnet | No |
| `art-pipeline` | Conversión a cómic retro, hojas de contacto y revisión de assets | `assets/`, `tools/` (`ref/` solo lectura) | Haiku* | Por lotes |
| `sound-designer` | Efectos ZzFX, voces, capas musicales, créditos | `src/audio/` (sonidos), `assets/audio/`, `CREDITOS.md` | Haiku | No |
| `qa-tester` | Ejecuta tests, contrato, bot y capturas; informa sin modificar nada | — (solo lectura) | Haiku | Sí |

\* Para modificar `tools/comic.mjs` o dibujar enfados nuevos se lanza con Sonnet. Regla general: si un agente con Haiku falla dos veces en la misma tarea, se repite con Sonnet.

### 11.2 Ciclo de una tarea

```
Encargo → PLAN (el agente investiga y propone, sin escribir) → ok del autor
→ EJECUCIÓN (se retoma el mismo agente con "PLAN APROBADO") → qa-tester → el autor fusiona
```

- **Proponer primero, siempre:** sin `PLAN APROBADO` en el encargo, un agente no escribe nada.
- **Retomar en lugar de relanzar:** tras el ok, se continúa el mismo agente, que conserva lo que ya leyó. Es más barato que lanzar uno nuevo.
- **Encargos acotados:** una tarea por agente (un microjuego, una regla del core…). Cada encargo indica la rama, las secciones de los documentos que hay que leer y el criterio de terminado.
- **Informes cortos** (15–20 líneas): qué se hizo, resultado de los tests y pendientes, sin pegar código.

### 11.3 Ramas y worktrees

- Cada tarea, en su rama: `agente/<rol>/<tarea>` (por ejemplo, `agente/microgame/hornear` o `agente/core/paciencia`).
- Las tareas en paralelo usan un **worktree de git** por agente: una carpeta de trabajo independiente sobre su rama, para que no se pisen.
- Los agentes hacen commit **solo en su rama**. Nunca fusionan, hacen push ni tocan la rama principal.
- **El autor decide cada fusión** después del informe de qa-tester.

### 11.4 Reglas generales

- Cada agente tiene un rol y unas **carpetas propias**. Lo que queda fuera de ellas no lo modifica: lo describe en su informe para que lo haga el agente responsable.
- **Definición de terminado** para cualquier tarea de código:
  1. Compila sin errores y pasa ESLint.
  2. La lógica nueva se escribió con TDD y pasa `npm test`.
  3. Si toca microjuegos, pasa el test de contrato y el bot (`npm run test:e2e`).
  4. Funciona en el navegador, con capturas de pantalla.
  5. Está documentado (`README.md` del microjuego o docs).

---

## 12. Decisiones pendientes

| Decisión | Estado |
|---|---|
| Resolución | **Decidido:** medidas de 960×540, dibujadas a 1920×1080 |
| Estilo visual | **Decidido:** cómic retro (GUIA-ARTE §1) |
| Soporte móvil | **Decidido:** sí, en horizontal |
| Pansín: ¿jefe o jugador? | **Decidido:** jefe (ver GDD) |
| Versión exacta de Phaser | **Decidido:** 4.3.0 |
| Fuente | Pendiente |
| Lista de microjuegos | **Decidido para la fase 1:** amasar, hornear, cortar y decorar (GDD §6.5) |
| Distribución de la pantalla (tienda, cola, zona del microjuego) | **Decidido:** cola arriba y microjuego sobre el mostrador (§3.2) |
| Idioma de los identificadores de código | **Decidido:** inglés |
| Herramienta de atlas | Pendiente |
