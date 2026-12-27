# Plan de trabajo — Pansin

> **Planificación en oleadas:** solo el hito actual está detallado; el siguiente, a grandes rasgos; el resto, en una línea.
> Al cerrar cada hito se juega, se revisa y se detalla el siguiente con lo aprendido.
> Lo actualiza la sesión principal al cambiar el estado de una tarea.

**Ciclo de cada tarea** (ESPECIFICACIONES §11): encargo → plan del agente → ok del autor → ejecución → qa-tester → **el autor fusiona**.

**Estados:** ⬜ pendiente · 🔄 en curso · 👀 en revisión (esperando qa o fusión) · ✅ fusionada

---

## Hito 0 — Esqueleto  *(terminado)*

**Objetivo:** proyecto mínimo y completo, con todas las piezas conectadas y probadas, y una plantilla de microjuego que sirva de referencia a los agentes.

| ID | Tarea | Quién | Rama | Depende de | Terminado cuando… | Estado |
|---|---|---|---|---|---|---|
| T0.1 | **Base:** instalar y configurar Vite, TypeScript (strict), Phaser, Vitest, Playwright, ESLint y Prettier. Scripts `npm`, `src/microgames/types.ts` (contrato) y hook de Prettier | Sesión principal (explicándolo) | `setup/base` | — | `npm run dev` muestra un lienzo vacío de 960×540; `npm test`, `npm run test:e2e` y `npm run lint` funcionan | ✅ |
| T0.2 | **Fundamentos del core:** `rng` (con semilla), `clock` (simulado, con escala y pausa) y bus de eventos tipado | core-dev | `agente/core/fundamentos` | T0.1 | Tests en verde; sin Phaser ni tiempo real en `src/core` | ✅ |
| T0.3 | **Paciencia y guardado:** paciencia del cliente con 3 estados y umbrales configurables; `save.ts` con versión, validación y migraciones | core-dev | `agente/core/paciencia-guardado` | T0.2 | Tests en verde | ✅ |
| T0.4 | **Presentación base:** escenas Boot, Preload y Shop; escalado nítido de 960×540 sobre píxeles físicos; aviso de girar el móvil; `InputManager` y `SimulatedInput`; adaptador de almacenamiento | presentation-dev | `agente/presentation/base` | T0.1 | Se ve nítido a 960×540 en escritorio y en móvil emulado; capturas | ✅ |
| T0.5 | **Infraestructura de microjuegos:** `MicrogameScene` (encima de Shop, dentro de su `area`), registro, test de contrato genérico, bot y capturas | presentation-dev | `agente/presentation/microjuegos` | T0.4, T0.9 | El test de contrato se ejecuta sobre el registro (vacío) sin errores | ✅ |
| T0.6 | **Plantilla "¡Dorado!"** (ESPECIFICACIONES §6.1) | microgame-dev | `agente/microgame/plantilla` | T0.2, T0.5 | Pasa el contrato y el bot en las 3 dificultades; README modelo | ✅ |
| T0.7 | **Cliente de prueba:** en la tienda, con la paciencia bajando y cambiando entre los 3 estados (sprite de la abuela con los efectos de enfado por código, GUIA-ARTE §4.2) | presentation-dev | `agente/presentation/cliente-prueba` | T0.3, T0.4 | Capturas de los 3 estados | ✅ |
| T0.9 | **Cambio a cómic retro:** herramienta `tools/comic.mjs` y documentos (sesión principal); dibujo a 1920×1080 con medidas de 960×540, escalado suave, cliente que cambia de sprite según su estado y efectos redibujados; al final, borrar los sprites pixelados y `tools/pixelate.mjs` | Sesión principal y presentation-dev | `agente/presentation/comic` | T0.7 | La abuela pasa por los 3 estados en el estilo nuevo, en escritorio y en móvil emulado; tests en verde | ✅ |
| T0.8 | **Verificación del hito** en `main` | qa-tester | — | Todas | Informe ✅ apto | ✅ |

**Oleadas (qué puede ir en paralelo):**
```
T0.1  →  T0.2 ∥ T0.4  →  T0.3 ∥ T0.7  →  T0.9  →  T0.5  →  T0.6  →  T0.8
```

---

## Hito 1 — Un día jugable  *(bucle terminado; los remates se cierran con el hito 1B)*

**Objetivo:** jugar un día completo, de la apertura a la evaluación de Pansin, para comprobar si el juego divierte. Clientes: abuela, monja y luchador, skins con su propio límite de paciencia (GDD §5.4). Productos y microjuegos: los 4 y 4 de GDD §6.5.

| ID | Tarea | Quién | Rama | Depende de | Terminado cuando… | Estado |
|---|---|---|---|---|---|---|
| T1.1 | **Producto en el contrato:** `ProductId` y recetas como datos en el core; `products` y `ctx.product` en el contrato; plantilla, lanzador y test de contrato adaptados | Sesión principal (explicándolo) | `setup/productos` | — | La plantilla pasa el contrato con cada producto que declara; tests en verde | ✅ |
| T1.2 | **Pedido y cola:** fichas de los 3 clientes, llegada, cola elegible y avance del pedido por los pasos de la receta, repitiendo solo el paso fallado | core-dev | `agente/core/pedido-cola` | T1.1 | Tests en verde | ✅ |
| T1.3 | **Reputación, bote y día:** precios y propinas, objetivo, hora de cierre y nota del día | core-dev | `agente/core/dia` | T1.2 | Tests en verde | ✅ |
| T1.4 | **Enfados del luchador y la monja:** ya dibujados; falta verificarlos y fusionarlos | qa-tester | `agente/art/enfados` | — | Los 3 estados de los 3 clientes están en `main` | ✅ |
| T1.5 | **Microjuego Amasar** (barra y tarta) | microgame-dev | `agente/microgame/amasar` | T1.1 | Pasa el contrato y el bot; README | ✅ |
| T1.6 | **Microjuego Cortar** (pan en rebanadas) | microgame-dev | `agente/microgame/cortar` | T1.1 | Pasa el contrato y el bot; README | ✅ |
| T1.7 | **Microjuego Hornear** (barra, magdalena y tarta) | microgame-dev | `agente/microgame/hornear` | T1.5, T1.6 | Pasa el contrato y el bot; README | ✅ |
| T1.8 | **Microjuego Decorar** (magdalena y tarta) | microgame-dev | `agente/microgame/decorar` | T1.5, T1.6 | Pasa el contrato y el bot; README | ✅ |
| T1.9 | **Tienda real:** cola con los 3 clientes, bocadillo con el producto y pasos encadenados | presentation-dev | `agente/presentation/tienda` | T1.2, T1.4 | Se atiende un pedido de varios pasos; capturas | ✅ |
| T1.10 | **Día completo:** objetivo, reputación, dinero, cierre y evaluación sencilla de Pansin | presentation-dev | `agente/presentation/dia` | T1.3, T1.9 | Se juega un día de principio a fin; el bot completa una jornada corta | ✅ |
| T1.11 | **Arte de la tienda:** fondo y dibujos de los 4 productos | Autor (imágenes) y art-pipeline | `agente/art/tienda` | — | Se ven en el juego y están en `CREDITOS.md` si son externos | ✅ |
| T1.12 | **Pulido de personajes:** verlos juntos en la cola e igualar el tamaño de las cabezas, los contornos y el contraste, los tonos de piel, el nivel de detalle y la lectura de ojos y bocas. Comparados el 2026-12-24: encajan bien y no hace falta tocar los colores; solo desentonan los enanos, que esperan una imagen del autor | art-pipeline | `agente/art/pulido` | T1.9 | El autor da el visto bueno | 🔄 |
| T1.13 | **Sonidos básicos** (ZzFX) | sound-designer | `agente/sound/basicos` (catálogo y mesas, en `main`) y `agente/presentation/audio` (en `main`: el juego suena con sonidos provisionales; falta la selección del autor) | T1.10 | El autor elige sonidos y voces en las dos mesas de desarrollo (sintéticos y reales); aciertos, fallos, dinero y microjuegos suenan | 🔄 |
| T1.14 | **Verificación del hito** en `main` | qa-tester | — | Todas | Informe ✅ apto | ⬜ |
| T1.15 | **Partida de prueba:** ¿divierte?, ¿se repite?, ¿qué productos o microjuegos cambian? Hecha antes de la verificación, sobre el bucle completo | Autor y sesión principal | — | T1.10 | Lo aprendido, en el hito 1B | ✅ |

**Oleadas (qué puede ir en paralelo):**
```
T1.1  →  T1.2 ∥ T1.4 ∥ T1.5 ∥ T1.6  →  T1.3 ∥ T1.7 ∥ T1.8 ∥ T1.9  →  T1.10 ∥ T1.12  →  T1.13  →  T1.14  →  T1.15
```
T1.11 no depende de nadie: puede avanzar en cualquier momento, cuando el autor tenga las imágenes.

### Lo aprendido en la partida de prueba
- **Se repite:** hay pocos microjuegos, y 3 de los 4 productos pasan por Hornear.
- **El día pierde interés al llegar al objetivo:** desde ahí no se nota ningún avance.
- **5 minutos se hacen largos**, al menos en los primeros días.

---

## Hito 1B — Intro y variedad  *(actual)*

**Objetivo:** que el juego empiece contando su historia y que un día deje de hacerse repetitivo. Se llama 1B para no renumerar los hitos siguientes, que se citan en otros documentos.

| ID | Tarea | Quién | Rama | Depende de | Terminado cuando… | Estado |
|---|---|---|---|---|---|---|
| T1B.1 | **Guion de la intro:** qué cuenta Pansin, en frases cortas, y si hacen falta viñetas (partiendo de PROMPTS §11) | Autor y sesión principal | — | — | Guion aprobado por el autor | ✅ |
| T1B.2 | **Imágenes de la intro:** generarlas (PROMPTS §11.1 a §11.6, más las 3 viñetas, sin prompt todavía) y convertirlas a cómic retro | Autor (imágenes) y art-pipeline | `agente/art/intro` | T1B.1 | El autor da el visto bueno | ✅ |
| T1B.3 | **Escena de la intro:** el guion de abajo, primero con imágenes provisionales y los sonidos escritos en pantalla. Se puede saltar siempre | presentation-dev | `agente/presentation/intro` | T1B.1; las imágenes definitivas, de T1B.2 | Se ve entera, se salta y enlaza con el día 1; capturas | ✅ |
| T1B.4 | **Elegir microjuegos y recetas:** mecánicas distintas entre sí y productos que no pasen siempre por Hornear. Los absurdos entran como **imprevistos**: a veces, uno irrumpe entre dos pasos de un pedido. Elegidos: Equilibrar (torre de profiteroles) y tres imprevistos, Espantar, Buscar y Cobrar | Autor y sesión principal | — | — | Lista cerrada y GDD §6 al día | ✅ |
| T1B.11 | **Imprevistos y torre de profiteroles en las reglas:** cuándo salen, propina y paciencia (GDD §6.7), la receta nueva y el contrato, que hoy ata cada microjuego a sus productos | Sesión principal (contrato) y core-dev | `agente/core/imprevistos` | T1B.4 | Tests en verde; la tienda puede lanzar un imprevisto | ✅ |
| T1B.5 | **Microjuegos nuevos:** Equilibrar, Espantar, Buscar y Cobrar, uno por agente y rama | microgame-dev, en paralelo | `agente/microgame/<nombre>` | T1B.11 | Pasan el contrato y el bot; README | ✅ |
| T1B.12 | **Segunda tanda de microjuegos:** Servir café, Espolvorear, Empaquetar y el imprevisto Aguantar la puerta, con el café y la caja de rosquillas; el luchador aguanta 40 s y Buscar dura 7,5 s | Sesión principal (recetas y ajustes) y microgame-dev, en paralelo | `agente/core/recetas-nuevas`, `agente/microgame/<nombre>` y `agente/core/ajustes-variedad` | T1B.5 | Pasan el contrato y el bot; README; el autor los prueba | ✅ |
| T1B.6 | **Ritmo del día:** servicio de 3 minutos antes del jefe, con el objetivo de monedas ajustado; racha después del objetivo (GDD §7.2), tiempo restante en minutos y Pansin lo explica en la intro | Sesión principal | `agente/core/ritmo-dia` | — | El autor juega un día y no se le hace largo | 🔄 |
| T1B.9 | **Jefe del día, diseño:** concretar el concepto de abajo: objeto y sabotaje de cada jefe, qué paga y qué pasa si se falla | Autor y sesión principal | — | T1B.1 | Diseño aprobado y GDD §4, §5.5 y §6.3 al día | ✅ |
| T1B.10 | **Jefe del día, con skin provisional:** llega a la hora de cierre y hace el pedido especial. Su aspecto va separado de su pedido, para cambiar solo la skin en el hito 7. Primero un jefe; si funciona, el resto de días | Sesión principal | `agente/core/jefe` | T1B.6, T1B.9 | El día se cierra con el jefe; el bot lo completa; capturas | ✅ |
| T1B.13 | **Imágenes de los microjuegos:** las 20 que faltan (PROMPTS §13.11 a §13.29 y la guinda, §10.13), y montarlas. Hechos: Equilibrar y Espantar. Gafas y dentadura de Buscar, en su rama: no se fusiona hasta tener los trastos (§13.13 y §13.14), porque lo que se busca canta demasiado. Faltan el resto de Buscar, Cobrar, Servir, Espolvorear, Empaquetar, Aguantar y la guinda de Decorar. Aparte: repetir la paloma glotona y los 3 iconos de pedidos (§13.30 a §13.32) | Sesión principal (generar y montar) y autor (elegir y guardar) | `agente/microgame/imagenes-<nombre>` | T1B.5, T1B.12 | Ningún microjuego usa dibujos provisionales; el autor da el visto bueno | 🔄 |
| T1B.14 | **Guardar la partida:** se guarda al acabar cada día; al abrir, «Continuar» o «Partida nueva»; confirmación antes de borrar, también en el final. En `main`; falta que el autor lo pruebe | core-dev y sesión principal | `agente/core/guardar-partida` | — | El autor cierra el juego, vuelve y sigue donde estaba | 👀 |
| T1B.15 | **Tercera ronda de ideas de microjuegos:** 40 ideas y 10 elegidas (GDD §6.5 y §6.7) | Autor y sesión principal | — | — | Lista cerrada y GDD §6 al día | ✅ |
| T1B.16 | **Título y menú principal** (GDD §2.3): «Pansin's Shitty Bakery» en tres tablones que caen, y el menú sobre la fachada de «Anoche». Se une al menú de la partida guardada; el infinito, «Cerrado por obras» | presentation-dev; imágenes, sesión principal | `agente/presentation/menu` | T1B.36 | Se entra a la historia desde el menú, con y sin partida guardada; la escena entera solo la primera vez; capturas; el autor lo aprueba | ✅ |
| T1B.17 | **Equilibrio de la semana:** jefe los 7 días (repite el alcalde) y perder un cliente quita 5 de reputación en vez de 8. Pendiente de decidir: objetivos de los días 4 a 7, umbral de las tres estrellas y objetivos secundarios | Sesión principal | `agente/core/equilibrio-semana` | T1B.10 | Lo juega el autor y alguien que no conozca el juego | 👀 |
| T1B.18 | **Preparar la tercera tanda:** día mínimo de cada imprevisto y producto, la brocheta de rosquillas, los textos y los nombres nuevos en las reglas | Sesión principal y core-dev | `agente/core/tercera-tanda` | T1B.15 | Tests en verde; la tienda puede lanzar los nuevos según el día | ✅ |
| T1B.19 | **Tercera tanda de microjuegos:** Clasificar, Ensartar, Alimentar, Abanicar, Proteger, Esconder, Esquivar, Pilotar, Trile y Saltar. En `main`; falta que el autor pruebe los últimos retoques | microgame-dev, en paralelo | `agente/microgame/<nombre>` | T1B.18 | Pasan el contrato y el bot; README; el autor los prueba | 👀 |
| T1B.20 | **Más clientes:** 11 elegidos (GDD §5.4), en tres grados de absurdo, con equilibrio entre personas, animales y objetos | Autor (elige) y sesión principal (propone) | — | — | Lista cerrada y GDD §5.4 al día | ✅ |
| T1B.21 | **Base de los juegos de jefe:** un contrato común sacado del juego del alcalde, un registro y una prueba que pasa cualquiera | Sesión principal | `agente/presentation/base-juegos-jefe` | T1B.10 | Tests en verde; el alcalde funciona igual que antes | ✅ |
| T1B.22 | **Tacha la frase,** el juego del escritor: el piloto, casi todo texto | microgame-dev | `agente/bossgame/escritor` | T1B.21 | Pasa la prueba de juegos de jefe; README; qa-tester; el autor lo prueba | ✅ |
| T1B.23 | **Cuatro juegos más** (GDD §6.3), uno por agente: bohemio, gigante, informático y dormilón | microgame-dev, en paralelo | `agente/bossgame/<jefe>` | T1B.22, apto en qa-tester | Como el del escritor | ✅ |
| T1B.25 | **Señales de humo,** el juego del pirata: el último, por si el autor cambia de opinión | microgame-dev | `agente/bossgame/pirata` | T1B.23 y confirmación del autor | Como el del escritor | ✅ |
| T1B.24 | **La persiana** de entrada, empezando por la del alcalde (GDD §6.3) | presentation-dev | `agente/presentation/persiana` | T1B.21 | Se ve, se salta y enlaza con la pelea; capturas; el autor la prueba | ✅ |
| T1B.26 | **Intermedio y bis, de prueba** en el bohemio: antes del final se para el reloj y el jefe suelta su gag en grande; si se acaba con tiempo, pide «¡Otra!» y lo que sobra se juega por monedas extra | microgame-dev | `agente/bossgame/intermedio-bis` | T1B.23 | qa-tester; el autor lo prueba y decide si se queda | ✅ |
| T1B.27 | **Intermedio y bis en los demás jefes,** y los retoques que pida el autor en sus juegos (el escritor, seguro) | microgame-dev, en paralelo | `agente/bossgame/<jefe>-<cambio>` | T1B.26, aprobada | Como el del escritor. Hechos todos menos el escritor, en espera; falta que el autor los pruebe | 🔄 |
| T1B.28 | **Rescate y dificultad:** el rescate se fija en 2600 monedas y lo demás se ajusta a él (cumplir justo los siete días da el rescate parcial): paga del jefe, duración del día, objetivos, estrellas y dificultad por días. Cierra lo pendiente de T1B.17 | game-designer y autor | `agente/core/rescate` | T1B.24, T1B.25 y T1B.27 | Simulación de la semana y semana entera jugada por el autor | 🔄 |
| T1B.29 | **Música de los días:** «Goblin Tinker Soldier Spy» en la tienda; el pirata cambia a «One-eyed Maestro» | sound-designer y autor | `main` | T1B.28 | El autor la elige de oído | 👀 Elegidas y puestas; falta que el autor las oiga en una partida |
| T1B.30 | **Sonidos definitivos:** elegir los de toda la partida, incluidos los de la persiana y la carcajada del bohemio, y confirmar las voces | Autor y sound-designer | `agente/sound/definitivos` | T1B.28 | Ninguno provisional; licencias en `CREDITOS.md` | ⬜ |
| T1B.31 | **Los tres finales** (GDD §2.1): diseño aprobado y hechos en su rama; falta que el autor los pruebe | Autor (diseño) y sesión principal | `agente/presentation/finales` | T1B.36 | Se ven los tres; el autor los aprueba | 🔄 |
| T1B.32 | **Diálogos de los amigos del autor** y textos definitivos, lo último de todo | Autor | `agente/presentation/dialogos` | Todas las demás | Ningún texto provisional | ⬜ |
| T1B.33 | **Precios absurdos:** en el pueblo de Pansin la inflación ha hecho estragos y la moneda son los «peñipuntos». Solo al mostrarlo, todo se multiplica por 10.000 (rescate: 26.000.000); por dentro, el juego sigue con sus números. Una única función, `src/i18n/money.ts`; en el marcador, lo ganado y una barra hasta el objetivo. El microjuego Cobrar no cambia | Sesión principal | `main` | T1B.24 | Ninguna cifra sin convertir ni cortada, también en móvil; mismas pruebas de lógica; capturas | 👀 |
| T1B.34 | **Transiciones del jefe:** paso fluido entre la tienda, la persiana, la pelea y la evaluación, con lo que trae Phaser; la música entra cuando aparece el jefe | presentation-dev | `agente/presentation/transiciones-jefe` | T1B.24 | qa-tester; el autor lo prueba | ✅ |
| T1B.36 | **Escena de entrada «Anoche»** (GDD §2.2): el secuestro en siluetas desde la calle y el título del juego, antes de la intro. Primero con fachada provisional; la definitiva se monta con el menú (T1B.16) | presentation-dev; imágenes, sesión principal | `agente/presentation/anoche` | T1B.3 | Se ve entera y se salta en cualquier momento; solo en partida nueva; capturas; el autor la aprueba | ✅ |
| T1B.37 | **Sorteo de jefes** (GDD §6.3): el presidente, el día 1; los demás, barajados con la semilla de la partida y sin repetir | Sesión principal | `agente/core/sorteo-jefes` | T1B.14 | Tests en verde; al continuar una partida sale el mismo jefe | ✅ |
| T1B.35 | **Una superficie propia por jefe** en lugar de la madera de la tienda. Alcalde: mesa de plenos con tapete granate; bohemio: tela india; escritor: página de su novela; gigante: mapa de rol; pirata: cubierta del barco; informático: pantalla del ordenador; dormilón: sábana entre nubes. Primero alcalde y bohemio | presentation-dev | `agente/presentation/superficies-jefe` | T1B.24 | Los juegos se leen igual o mejor; capturas; el autor aprueba las dos primeras antes de seguir | ✅ |
| T1B.38 | **Toda acción suena:** efectos para Amasar, Cortar, Decorar, Hornear y los toques de la tienda; pasos de Pansin sintéticos, al ritmo de sus pies, y una prueba que caza microjuegos mudos. Los cinco efectos nuevos son propuesta | Sesión principal; el autor elige en `/mesa-goofy.html` | `main` | T1B.30 | El autor los elige y los oye en una partida | 👀 |
| T1B.39 | **Entrada a la tienda, pausada** (guion de abajo), con la voz de Pansin y su bigote moviéndose siempre que habla, y de 3 a 6 viñetas | presentation-dev; imágenes, sesión principal | `agente/presentation/entrada-tienda` | T1B.3 | Se ve, se oye y se salta; el autor la aprueba | 👀 Hecha en una sola toma desde el título hasta el mostrador, portazo incluido; falta que el autor la apruebe. Con ella van la letra, los bocadillos, los botones de saltar y sonido, las respuestas y la música de la tienda |
| T1B.40 | **«Anoche» y «Siete noches después», versión larga** (GDD §2.1 y §2.2) | presentation-dev; imágenes, sesión principal | `agente/presentation/escenas-largas` | T1B.39 | El autor las aprueba | ⬜ |
| T1B.41 | **Onboarding de Pansin:** señala el rollo, las monedas y la racha en su sitio; luego, una práctica con dos clientes para aprender la paciencia; y el día 3, con el tiempo parado, explica que se puede colar a otro | Sesión principal | `main` | T1B.39 | Alguien que no conoce el juego sabe qué hacer sin preguntar | 👀 Hecho, con frases provisionales; falta que el autor lo pruebe |
| T1B.42 | **Última ronda de microjuegos,** los 7 de la cuarta tanda (GDD §6.7): ¡Desenrolla!, ¡Afeita!, ¡Desatasca!, ¡Conecta!, ¡Ordena!, ¡Repite! y ¡Foto!. Hechos con dibujos provisionales donde faltan imágenes | Autor (elige) y sesión principal | `main` | T1B.28 | Pasan el contrato y el bot; README; imágenes definitivas; el autor los prueba | 🔨 |
| T1B.43 | **Repaso tras la partida completa:** café y pelea con sonido continuo, voces de clientes y de Pansin, pausa antes del primer jefe, sucesos repetidos (GDD §9.1.1), ¡Desatasca! rehecho, ¡Afeita! y ¡Ordena! más fáciles | Sesión principal | `main` | T1B.42 | El autor lo prueba | 👀 |
| T1B.44 | **Imágenes del repaso final** (PROMPTS §16) y montarlas. Hechas todas. Además, fuera de esa lista: Pansin aplaudiendo, la guinda y la crema de Decorar, el vapor y el humo, lo que cuelga en ¡Aguanta!, y el charco y la nata. La freidora no se usa: el bohemio ya tenía las suyas | Sesión principal; el autor conecta Gemini | `main` | T1B.43 | No queda dibujo por código que desentone | 🔨 |
| T1B.45 | **Animaciones y sonidos que faltan** (lista de abajo) | Sesión principal | `main` | T1B.44 | El autor las aprueba | ⬜ |
| T1B.7 | **Verificación** en `main`, junto con la T1.14 | qa-tester | — | Todas, más T1.12 y T1.13 | Informe ✅ apto | ⬜ |
| T1B.8 | **Segunda partida de prueba:** ¿sigue siendo repetitivo? Detalle del hito 2 | Autor y sesión principal | — | T1B.7 | Hito 2 detallado | ⬜ |

**Oleadas (qué puede ir en paralelo):**
```
T1B.1 ∥ T1B.4 ∥ T1B.6  →  T1B.2 ∥ T1B.3 ∥ T1B.9 ∥ T1B.11 ∥ T1.12 ∥ T1.13  →  T1B.5 ∥ T1B.10  →  T1B.7  →  T1B.8
```
La intro se apoya mucho en el sonido (pasos, campanilla y portazo): sus efectos se añaden a la T1.13.

### Orden hasta terminar
Decidido con el autor el 2026-12-25:
1. **Jefes:** retoques, intermedio y bis, pirata y persiana (T1B.24 a T1B.27).
2. **Rescate, paga del jefe y dificultad por días** (T1B.28).
3. **Música de los días y sonidos definitivos** (T1B.29 y T1B.30).
4. **Menú, cinemática de entrada y finales** (T1B.16, «Pulido general» y T1B.31).
5. **Carteles, bocadillos y textos,** con los diálogos de los amigos al final (T1B.32).

Las mejoras entre días quedan para una segunda versión o para el modo infinito.

### Animaciones y sonidos que faltan
Del repaso del 2026-12-26. Las imágenes van aparte, en PROMPTS §16.

| Tipo | Qué falta | Dónde |
|---|---|---|
| Animación | ✅ Hechas: el bigote de Pansin al hablar, los pasos de los porteadores, la pelea a oscuras y los rebotes de ¡Afeita!, ¡Conecta!, ¡Ordena!, ¡Repite! y ¡Foto! | — |
| Sonido | Brocha o espuma propias; ahora comparte el del cuchillo | ¡Afeita! |
| Sonido | Los mundos de los jefes no tienen ambiente de fondo | Los siete jefes |

### Guion de la intro
Aprobado por el autor (el remate del libro y la calma del final son propuesta: los textos los retocará él). El jugador entra a comprar y acaba contratado por la cara. Antes va la escena «Anoche» (GDD §2.2).

| Momento | Qué pasa | Texto |
|---|---|---|
| Negro | Pasos, campanilla, retortijón, pedo y cascada | — |
| Tienda vacía | Más ruidos tras la puerta del fondo | — |
| Baño | Pansin con la carta; la baja y te mira | "…Ocupado." |
| Portazo | Sin cortes: te cierra la puerta en la cara, se oyen la cisterna, los apuros y dos golpes, sale con las manos en la barriga y se retrocede con él hasta el mostrador | — |
| Mostrador | Brazos en alto; la carta cae sobre el mostrador | "¡Putos críos cabezones! ¡Se la han llevado!" |
| Viñeta 1 | Se la llevan | "Llegaron de noche, antes de que pudiera rellenarle el croissant. Treparon como putas arañas, joder." |
| Viñeta 2 | Él, en el váter | "Quise salvar a mi amorcito, pero el lado oscuro ganó esa batalla." |
| Viñeta 3 | La nota | "¡Y ahora me piden un pastón! 26 millones de peñipuntos…" |
| Vuelta, en el mostrador | Se aleja el plano: las viñetas eran las páginas de un libro. Pansin lo lee de pie tras el mostrador, donde ya estaba | "Joder, siete días… y yo sin poder salir del váter." |
| Remate del libro | Pasa la página y no hay más | "Y ya está. Vaya mierda de final." |
| Oferta, en el mostrador | Baja el libro y te mira. Dos respuestas: "No, la verdad" y "Solo quiero comprar una baguette" | "Oye, chaval… ¿Te importaría ayudarme?" |
| Da igual la respuesta | Sigue en el mostrador, y ahí llega el primer pedido | "Me la suda, a currar." |
| Primer pedido guiado | La abuela pide pan en rebanadas; no pierde paciencia y, si se falla, se repite | "¡Toca aquí, joder!" |
| Pedido hecho | Sobre la tienda a oscuras, una mano señala el rollo de la reputación, que se va gastando | "¿Ves esto? Es la reputación de la tienda. Si la cagas, se pierde. Y sin papel, nos vamos a la mierda." |
| Objetivo | La mano señala el marcador del día | "2.000.000 monedas al día… Sí, la inflación está fatal. Tienes 3 minutos, después cerramos. No estoy para tanto trote." |
| Racha | El marcador, ya en verde y con la racha en marcha | "¿Ya las tienes? Pues no pares: cada pedido sin cagarla paga más. Si fallas, a tomar por culo la racha." |
| Práctica | La monja y el luchador a la vez. La paciencia corre más de lo normal, pero se para antes de que se vayan; los fallos no cuentan | "Ahora vienen dos. Al que espera se le va poniendo roja la cara. Si se cabrea, se pira." y "Se está cabreando. ¡Corre, que se pira!" |
| Huida | Corre al baño y portazo | "Ale, pues ya sabes. ¡ME CAGO!" |
| La calma | Tienda vacía y en silencio un par de segundos: el único respiro antes del jaleo | — |
| Tras la puerta | Pansin, desde dentro y más bajito | "Mi pobre Eloise, qué pena más grande." |
| Tras la puerta | — | "Ella me hacía el café por las mañanas. Negro como su bigote." |
| Tras la puerta | — | "Ayúdame a traerla de vuelta. …Y también papel. Sobre todo papel." |
| Final | Suena la campanilla y empieza el día 1 | — |

**Entrada nueva** *(pedida por el autor el 2026-12-26; hecha, por aprobar; T1B.39)*. Sustituye a los tres primeros momentos de la tabla. Pansin no busca trabajador: el jugador es un cliente que pasaba por allí. Los textos se fijan al final.

| Momento | Qué se ve | Qué se oye |
|---|---|---|
| La puerta | El jugador llega a la tienda y abre | La puerta y la campanilla: alguien ha entrado. Desde aquí, pedos, retortijones y plofs al fondo, uno cada 0,6 s más o menos: está en un buen apuro |
| Entra | La cámara avanza al ritmo de sus pasos, sin prisa | Un paso por cada vaivén |
| Mira | A un lado y al otro: no hay nadie | Los ruidos siguen, detrás de la puerta del fondo |
| Va al baño | La cámara camina hacia esa puerta | Pasos; los ruidos, más fuertes |
| Abre | Pansin, cagando | La puerta del baño. Desde aquí, siempre que habla suena su voz y se le mueve el bigote al mismo ritmo |

Los ruidos del baño volverán a sonar de vez en cuando durante los días, espaciados y sin tapar los de acierto y fallo (T1.13).

### Concepto del jefe del día
Diseño cerrado con el autor en GDD §6.3: el alcalde y su estatua de chocolate. Se hace por partes, para probar si divierte antes de adornarlo:
1. Reglas y pelea jugable, con dibujos provisionales *(hecho)*. Se prueba con `?jefe=ya`.
2. Imágenes del autor: el alcalde esperando y comiendo, ya en la pelea *(hecho)*.
3. Cinemática de entrada, planos grandes al entrar y al final, y tienda en penumbra *(hecho y aprobado)*. Las frases durante la pelea se probaron y se quitaron.
4. Al final del proyecto: darle más protagonismo en la escena y, si convence, los microjuegos vestidos de chocolate.

Desde el 2026-12-24 viene los 7 días, y repite el alcalde (hoy, el presidente de la asociación de vecinos) hasta el sorteo de T1B.37.

### Cierre de los jefes
Los siete están en `main`, con sus dibujos, su voz y su música. Se prueban con `?jefe=ya` (el alcalde) y `?jefe=bohemio`, `escritor`, `gigante`, `pirata`, `informatico` o `dormilon`. Falta:
1. **Voces:** elegidas y montadas; falta que el autor las confirme de oído.
2. **Su propio juego:** el del alcalde está hecho; los otros seis, uno largo por jefe, están diseñados en GDD §6.3 (T1B.22, T1B.23 y T1B.25).
3. **Fondos:** el sueño del dormilón, el cuarto del informático y la asociación de vecinos (PROMPTS §12).
4. **Detalles visuales**, más adelante: restos claros del fondo en el contorno de algunos jefes (se arregla afinando el recorte en `tools/comic.mjs`) y el gigante, que se pierde contra la taberna.
5. **La persiana** de entrada (T1B.24), qué día sale cada uno y sus frases definitivas.

### Pulido general
Pedido por el autor; falta decidir cuándo entra cada cosa.
- **Interfaz integrada con la estética del juego:** botones, tipografía, marcador de monedas y tiempo, el rótulo de la reputación y todo lo que hoy parezca ajeno.
- **Reputación** *(hecho)*: un rollo de papel higiénico rotulado, a la izquierda de la cola, que se va gastando. Pansin lo explica en la intro.
- **Sonido de abrir la puerta** cuando Pansin sale del baño (T1.13).
- **Animar a Pansin** en toda la intro y cuando grita "¡Toca el bocadillo, coño!".
- **Retocar la intro**, al final del proyecto.
- **Resaltar el bocadillo** en el pedido guiado *(hecho)*: la tienda se oscurece y una mano enseña dónde tocar.

---

## Más adelante

| Hito | Contenido |
|---|---|
| 2 | Semana completa: 7 días con la estructura del primero, cada uno más difícil y con más monedas que ganar; objetivo secundario del día 2 al 7 (GDD §4); bote del rescate, 3 finales (T1B.31) y recetario (colección de productos desbloqueados) |
| 3 | Eventos (sabotajes, positivos, hora punta) y resto de clientes |
| 4 | Música por capas, voces sintéticas y "jugo" completo |
| 5 | 10 o más microjuegos en paralelo |
| 6 | Pulido para móvil y PWA, y bocadillo del pedido que cambia de forma con el humor del cliente (redondo, tembloroso, de pinchos) |
| 7 | Clientes estrella (amigos del autor) como **jefe de cada día**: sustituyen a las skins provisionales del hito 1B, con su voz, sus frases y, si el autor quiere, reglas propias |
| 8 | Modo infinito y reto diario. Quizá con las mejoras entre días, aplazadas a una segunda versión |

---

## Registro

| Fecha | Evento |
|---|---|
| 2026-12-21 | Diseño y preparación completos (documentos, agentes y permisos). Repositorio remoto creado. Plan iniciado. |
| 2026-12-21 | Distribución de pantalla decidida: cola arriba y microjuego sobre el mostrador. Pansin interviene como termómetro del día. |
| 2026-12-22 | Estilo visual decidido: cómic retro en lugar de pixel art. Se cambia antes de la T0.5 para que los microjuegos nazcan ya con él. |
| 2026-12-22 | Hito 0 terminado: verificación en `main` apta (129 tests unitarios y 47 de navegador, versión final y lint). |
| 2026-12-22 | Clientes simplificados: los normales son skins con su paciencia; las reglas especiales quedan para los clientes estrella. Hito 1 con abuela, monja y luchador. |
| 2026-12-22 | Los pedidos son productos con receta: de 1 a 3 microjuegos encadenados automáticamente. 4 productos y 4 microjuegos de prueba. Hito 1 detallado. |
| 2026-12-22 | Bucle del primer día terminado y probado por el autor: divierte menos por repetición y porque tras el objetivo no se avanza. Nuevo hito 1B: intro y más microjuegos. |
| 2026-12-22 | Cada día cerrará con un cliente estrella que hace de jefe. La mecánica se hace en el hito 1B con skins provisionales; los amigos del autor llegan en el hito 7. |
| 2026-12-22 | El servicio baja a 3 minutos, porque el día se cierra con el jefe. El bocadillo cambiará de forma con el humor del cliente. |
| 2026-12-22 | Los microjuegos absurdos entran como imprevistos entre los pasos de un pedido. |
| 2026-12-22 | Primera tanda de microjuegos nuevos: Equilibrar, con la torre de profiteroles, y los imprevistos Espantar, Buscar y Cobrar. |
| 2026-12-23 | Intro con sus dibujos, imprevistos y los cuatro microjuegos nuevos, en `main`. El autor los prueba: gustan y se nota más variedad, aunque quiere muchos más. Su día: 588 monedas de 300, 27 de 28 pedidos perfectos y ningún cliente perdido, así que falta tensión (T1B.6). |
| 2026-12-23 | Ritmo del día (T1B.6), a falta de que lo pruebe el autor: servicio de 3 minutos, objetivo de 200 monedas, clientes más seguidos y racha tras el objetivo. |
| 2026-12-23 | El autor prueba el día de 3 minutos: 404 monedas, 18 de 19 pedidos perfectos y 3 clientes perdidos. Hay más tensión, pero tras el objetivo aún se le hace largo: falta el jefe. Tres estrellas a 400, la racha aguanta si se va alguien de la cola y Buscar tiene cuatro objetos. Después del jefe, la estructura se repite los 7 días, cada vez más difícil. |
| 2026-12-23 | Decidido: las monedas que pide el día suben a lo largo de la semana y, del día 2 al 7, hay un objetivo secundario opcional con premio. Se hace después del jefe, con los 7 días. |
| 2026-12-23 | Jefe del día diseñado con el autor: el alcalde pide una estatua suya de chocolate y se la va comiendo. Primera versión jugable, con dibujos provisionales. Las tres estrellas suben a 450 monedas. |
| 2026-12-23 | Segunda tanda de microjuegos, con cuatro agentes en paralelo: Servir café, Espolvorear, Empaquetar y Aguantar la puerta. El alcalde estrena sus dibujos. |
| 2026-12-23 | El autor prueba el día con todo junto y empieza a notar la variedad: 495 monedas (tres estrellas), 5 de 6 luchadores servidos, racha de 8 y el alcalde vencido con unos 17 s de sobra. Hornear y Decorar bajan de la mitad de los microjuegos al 38 %. Buscar iba justo y pasa de 6 a 7,5 s. |
| 2026-12-23 | El autor aprueba la cinemática del alcalde, sin frases durante la pelea. Su escena se retocará al final para darle más protagonismo. |
| 2026-12-24 | Imágenes de Equilibrar y Espantar montadas y guardado de partida programado, en sus ramas. Dos mesas para que el autor elija los sonidos. Siguiente: resto de imágenes, otra ronda de ideas de microjuegos y menú principal con historia e infinito. |
| 2026-12-24 | Todas las ramas fusionadas en `main`: 1033 tests unitarios y 190 de navegador en verde. |
| 2026-12-24 | Simulación de la semana: a un jugador muy bueno le sale redonda, pero uno medio solo llega al rescate parcial el 15 % de las veces. El perfil medio es una suposición: hace falta que juegue alguien de fuera. El autor aprueba el jefe diario y bajar el castigo por cliente perdido. |
| 2026-12-24 | Tercera ronda de ideas: el autor elige diez microjuegos, sobre todo absurdos. La tienda se irá volviendo más absurda a lo largo de la semana (GDD §8.3). |
| 2026-12-24 | Los diez microjuegos de la tercera tanda y los sprites de once clientes, fusionados en `main` sin conflictos. Pruebas con todo junto: 1290 unitarias y 256 de navegador en verde, tras corregir una prueba que no contaba con el día de desbloqueo de la brocheta. En marcha: los once clientes en la tienda, los sonidos elegidos y sus voces y una búsqueda de fallos. |
| 2026-12-24 | Once clientes en la tienda, sonidos elegidos y voces nuevas, en `main`: 1377 pruebas unitarias y 267 de navegador en verde. Arreglos tras la búsqueda de fallos, en `agente/microgame/arreglos-qa`: más luz en cuatro microjuegos con el apagón, el dedo ya puesto cuenta al empezar, tarta del Payaso más lenta y castigo por barrer al aire en la Nube. |
| 2026-12-25 | Los siete jefes en `main`, con su mundo, su voz y su música, y el alcalde con su propio juego. Los juegos de los otros seis, uno largo por jefe, pasan al GDD; el del escritor será el piloto. |
| 2026-12-25 | «Tacha la frase», el juego del escritor, apto en qa-tester (1465 pruebas unitarias y 287 de navegador) y a falta de que lo pruebe el autor. En marcha, en paralelo: bohemio, gigante, informático y dormilón. |
| 2026-12-25 | Bohemio, gigante, informático y dormilón, aptos en qa-tester, cada uno en su rama y a falta de que los pruebe el autor. Queda el pirata, que espera su confirmación. Por mirar al probarlos: con tres fallos no se llega al final en ninguno de los cuatro. |
| 2026-12-25 | Los cinco juegos de jefe, en `main` (1577 pruebas unitarias y 307 de navegador). La persiana y el corte del servicio, hechos y con las pruebas en verde, a falta de que los pruebe el autor. Por decidir antes de fusionarla: el corte quita entre un 13 y un 23 % de lo que se gana en un día. |
| 2026-12-25 | Orden de lo que queda decidido con el autor. El rescate se fija en 2600 monedas y las mejoras se aplazan. Los jefes prueban un intermedio y un bis, empezando por el bohemio; la duración del día no se toca hasta verlo. |
| 2026-12-25 | La moneda del juego son los «Peñipuntos» y las cantidades se verán multiplicadas por un millón, sin cambiar el equilibrio (T1B.33). |
| 2026-12-25 | Persiana, intermedio y bis del bohemio y estatua sin deformaciones, aprobados por el autor y en `main`. En marcha: el juego del pirata (Señales de humo, ya con intermedio y bis), las transiciones del jefe y las dos primeras superficies propias. |
| 2026-12-25 | Los siete jefes, con su mundo y su mesa dibujados (T1B.35), y los objetos del bohemio y del informático con sus imágenes, en `main`. Pendiente: montar las imágenes del dormilón, el gigante, el pirata y las dos poses del alcalde, y que el autor elija en la mesa de voces (`agente/sound/voces-texto`, sin fusionar). |
| 2026-12-26 | El autor prueba el juego: gusta, pero la dificultad se queda corta al dominarlo y la intro va deprisa. Decidido: el ritmo sube con los pedidos perfectos y baja al fallar (GDD §8.4), toda acción suena, la entrada a la tienda se rehace más pausada, y habrá una última ronda de microjuegos absurdos. Hechos el ritmo, los sonidos y el registro automático de cada día en `registros/`, a falta de que los pruebe el autor. |
| 2026-12-26 | Con el autor: botones de saltar y sonido en dos redondeles, respuestas en bocadillos pequeños, portazo y salida del baño sin cortes, más ruidos en la entrada, tutorial con práctica y explicación de la cola elegible el día 3. El pirata pasa a «One-eyed Maestro». Todo a falta de que lo pruebe. De imágenes quedan tres (PROMPTS §16.14 a §16.16). |
| 2026-12-27 | Montados el cartel de cada día y el resumen en papel higiénico (con Pansin aplaudiendo o llorando), los ajustes dentro del zapato del menú, la mezcla de sonido por papeles (`AUDIO.mix`), las cifras por 10.000 en lugar de por un millón, los textos del autor y las últimas imágenes. Por decidir: música distinta según el día; la recomendación es dejar una sola y, como mucho, otra el día 7. |
| 2026-12-27 | Retoques con el autor: tras las viñetas, Pansin sigue en el mostrador en vez de volver al váter; botones de madera, sacados del cartel del menú; Pansin llora y se suena si el día se suspende; se asoma de cuerpo entero antes del primer jefe; dibujo propio para los siete ladrones y las once cosas que caen en el juego del escritor; amanecer del menú en degradado y carteles más arriba; todas las voces a velocidad ×1. Borradas las 115 ramas ya fusionadas y sus carpetas de trabajo. |
