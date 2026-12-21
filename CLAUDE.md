# Pansín — guía para Claude y los agentes

Juego de navegador en pixel art (ordenador y móvil en horizontal). Eres el aprendiz de Pansín, un panadero
con diarrea explosiva aguda: atiendes a clientes absurdos resolviendo sus pedidos con microjuegos rápidos,
bajo presión del tiempo, para reunir en 7 días el rescate de su amada. Proyecto personal y no comercial,
hecho para aprender orquestación de agentes.

## Documentos: la fuente de verdad

Este archivo **no repite** lo que dicen los documentos: los señala. Ante cualquier duda, manda el documento.

| Tema | Documento |
|---|---|
| Técnico: tecnologías, arquitectura, contrato de microjuegos, tests, guardado, convenciones | `docs/ESPECIFICACIONES.md` |
| Diseño: bucle, clientes, eventos, progresión, historia, finales | `docs/GDD.md` |
| Arte y sonido: paleta, tamaños, prompts, pipeline | `docs/GUIA-ARTE.md` *(pendiente)*; de momento, `docs/prompt-personajes.md` |

Antes de escribir código, lee `docs/ESPECIFICACIONES.md`. Antes de tocar diseño, lee `docs/GDD.md`.
Si una petición choca con un documento, **pregunta** antes de improvisar.

## Cómo trabajar con el usuario

- Todo en **español**: conversación, documentación y comentarios. Los identificadores de código van en inglés.
- **No crear ni modificar documentos** (`docs/`, `CLAUDE.md`) sin su ok explícito. Proponer primero y escribir después.
- **Preguntas de una en una**, con opciones y una recomendada (herramienta de preguntas con opciones).
- **Ser didáctico en las decisiones de código.** Explicar qué es cada pieza, por qué se elige y qué alternativa se descarta, con ejemplos del propio juego. El usuario quiere aprender.
- Recomendar con criterio en lugar de enumerar opciones sin opinión.
- El usuario es el autor del diseño: ideas propias (clientes, eventos, dolencias de Pansín) se proponen como *idea* y no se dan por decididas.

## Reglas que no se rompen

1. **Arquitectura en capas:** `src/core` es lógica pura y **nunca importa Phaser**. La presentación usa el core, nunca al revés (ESPECIFICACIONES §4).
2. **TDD** en `src/core` y en `microgames/*/logic.ts`: primero el test que falla (§10).
3. **Nada de `Math.random()` ni del tiempo real** en la lógica: se usan el RNG con semilla (`core/rng.ts`) y el reloj simulado (`core/clock.ts`).
4. **Microjuegos:** se crean **copiando la plantilla** `src/microgames/_plantilla/` (§6.1). Cumplen el contrato (§6), solo tocan su carpeta, dibujan solo en `ctx.area` y pasan el test de contrato.
5. **Entrada abstracta:** nada de leer teclas ni eventos del navegador directamente; se usa el `InputManager` (§3.1).
6. **Pixel art nítido:** resolución interna 960×540, escalado entero y nunca escalar sprites por factores no enteros (§3).
7. **Textos visibles** en `src/i18n/es.ts`; **valores de equilibrio** en `src/config.ts`.
8. **Licencias:** todo asset externo se anota en `CREDITOS.md` en el mismo commit en que se añade.
9. **Terminado** significa cumplir la definición de terminado de ESPECIFICACIONES §11.

## Comandos

```bash
# Pixelar una imagen generada por IA (personajes: 128 px, paleta cálida)
node tools/pixelate.mjs ref/<tipo>/<nombre>.png assets/sprites 128 calida

# Cuando exista el esqueleto (hito 0):
npm run dev        # servidor de desarrollo
npm test           # tests unitarios (Vitest)
npm run test:e2e   # contrato de microjuegos, bot y humo (Playwright)
npm run build      # versión final
```

## Estado actual

> Actualizar esta sección al cambiar de fase.

- **Fase:** diseño y documentación. **Todavía no existe el esqueleto de código.**
- **Hecho:** especificaciones, GDD (clientes, eventos e historia), prueba de pixelado (`assets/sprites/pansin_128px_calida.png`).
- **Pendiente, por orden aproximado:**
  1. Guía de arte (`docs/GUIA-ARTE.md`).
  2. Definir los agentes (`.claude/agents/`), adaptando algunos de Claude-Code-Game-Studios (MIT).
  3. Esqueleto (hito 0), con un microjuego de ejemplo que sirva de plantilla.
  4. Bocetos de pantalla.
- **Para el final:** clientes estrella basados en amigos del usuario.

## Notas

- `ref/personajes/pansin.png` es el original de Pansín (imagen de prueba, cortada por las piernas: habrá que regenerarlo de cuerpo entero con el prompt).
