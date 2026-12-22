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

## Hito 1 — Un día jugable  *(a grandes rasgos)*

- ✅ Bocetos de pantalla: distribución de la tienda, la cola y la zona del microjuego (adelantado; ver ESPECIFICACIONES §3.2).
- Tienda real: mostrador con un cliente y cola elegible.
- 2–3 tipos de cliente con sus reglas.
- Reputación y bote.
- Día con objetivo y hora de cierre; evaluación sencilla de Pansín.
- 3–4 microjuegos.
- Primer arte real: Pansín y 3 clientes de cintura para arriba y el fondo de la tienda.
- **Pulido final de personajes**, cuando estén todos: verlos juntos en la cola e igualar el tamaño de las cabezas, los contornos y el contraste, los tonos de piel, el nivel de detalle y la lectura de ojos y bocas.
- Sonidos básicos (ZzFX).
- **Cierre:** partida de prueba y detalle del hito 2 con lo aprendido.

---

## Más adelante

| Hito | Contenido |
|---|---|
| 2 | Semana completa: mejoras roguelite, bote del rescate y 3 finales |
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
