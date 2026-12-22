# Plan de trabajo — Pansín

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

## Hito 1 — Un día jugable  *(actual)*

**Objetivo:** jugar un día completo, de la apertura a la evaluación de Pansín, para comprobar si el juego divierte. Clientes: abuela, monja y luchador, skins con su propio límite de paciencia (GDD §5.4). Productos y microjuegos: los 4 y 4 de GDD §6.5.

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
| T1.10 | **Día completo:** objetivo, reputación, dinero, cierre y evaluación sencilla de Pansín | presentation-dev | `agente/presentation/dia` | T1.3, T1.9 | Se juega un día de principio a fin; el bot completa una jornada corta | ✅ |
| T1.11 | **Arte de la tienda:** fondo y dibujos de los 4 productos | Autor (imágenes) y art-pipeline | `agente/art/tienda` | — | Se ven en el juego y están en `CREDITOS.md` si son externos | 🔄 |
| T1.12 | **Pulido de personajes:** verlos juntos en la cola e igualar el tamaño de las cabezas, los contornos y el contraste, los tonos de piel, el nivel de detalle y la lectura de ojos y bocas | art-pipeline | `agente/art/pulido` | T1.9 | El autor da el visto bueno | ⬜ |
| T1.13 | **Sonidos básicos** (ZzFX) | sound-designer | `agente/sound/basicos` | T1.10 | Aciertos, fallos, dinero y microjuegos suenan | ⬜ |
| T1.14 | **Verificación del hito** en `main` | qa-tester | — | Todas | Informe ✅ apto | ⬜ |
| T1.15 | **Partida de prueba:** ¿divierte?, ¿se repite?, ¿qué productos o microjuegos cambian? Detalle del hito 2 con lo aprendido | Autor y sesión principal | — | T1.14 | Hito 2 detallado | ⬜ |

**Oleadas (qué puede ir en paralelo):**
```
T1.1  →  T1.2 ∥ T1.4 ∥ T1.5 ∥ T1.6  →  T1.3 ∥ T1.7 ∥ T1.8 ∥ T1.9  →  T1.10 ∥ T1.12  →  T1.13  →  T1.14  →  T1.15
```
T1.11 no depende de nadie: puede avanzar en cualquier momento, cuando el autor tenga las imágenes.

### Para revisar
- **Duración del día:** 5 minutos se hacen largos, al menos en los primeros días, que son los más fáciles. Revisarla junto con el objetivo de monedas, y mostrar el tiempo que queda en minutos.

---

## Más adelante

| Hito | Contenido |
|---|---|
| 2 | Semana completa: mejoras roguelite, bote del rescate, 3 finales y recetario (colección de productos desbloqueados) |
| 3 | Eventos (sabotajes, positivos, hora punta) y resto de clientes |
| 4 | Música por capas, voces sintéticas y "jugo" completo |
| 5 | 10 o más microjuegos en paralelo |
| 6 | Pulido para móvil y PWA |
| 7 | Clientes estrella (amigos del autor) |
| 8 | Modo infinito y reto diario |

---

## Registro

| Fecha | Evento |
|---|---|
| 2026-12-21 | Diseño y preparación completos (documentos, agentes y permisos). Repositorio remoto creado. Plan iniciado. |
| 2026-12-21 | Distribución de pantalla decidida: cola arriba y microjuego sobre el mostrador. Pansín interviene como termómetro del día. |
| 2026-12-22 | Estilo visual decidido: cómic retro en lugar de pixel art. Se cambia antes de la T0.5 para que los microjuegos nazcan ya con él. |
| 2026-12-22 | Hito 0 terminado: verificación en `main` apta (129 tests unitarios y 47 de navegador, versión final y lint). |
| 2026-12-22 | Clientes simplificados: los normales son skins con su paciencia; las reglas especiales quedan para los clientes estrella. Hito 1 con abuela, monja y luchador. |
| 2026-12-22 | Los pedidos son productos con receta: de 1 a 3 microjuegos encadenados automáticamente. 4 productos y 4 microjuegos de prueba. Hito 1 detallado. |
