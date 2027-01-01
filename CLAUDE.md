# Pansín — guía para Claude y los agentes

Juego de navegador con estilo de cómic retro (ordenador y móvil en horizontal). Eres el aprendiz de Pansín, un panadero
con diarrea explosiva aguda: atiendes a clientes absurdos resolviendo sus pedidos con microjuegos rápidos,
bajo presión del tiempo, para reunir en 7 días el rescate de su amada. Proyecto personal y no comercial,
hecho para aprender orquestación de agentes.

## Documentos: la fuente de verdad

Este archivo **no repite** lo que dicen los documentos: los señala. Ante cualquier duda, manda el documento.

| Tema | Documento |
|---|---|
| Técnico: tecnologías, arquitectura, contrato de microjuegos, tests, guardado, convenciones | `docs/ESPECIFICACIONES.md` |
| Diseño: bucle, clientes, eventos, progresión, historia, finales | `docs/GDD.md` |
| Arte y sonido: paleta, tamaños, prompts, pipeline | `docs/GUIA-ARTE.md` |
| Plan de trabajo: hitos, tareas, dependencias y estado | `docs/PLAN.md` |
| Registro de decisiones del autor: decidido, provisional, pendiente y descartado | `docs/DECISIONES.md` |

Antes de escribir código, lee `docs/ESPECIFICACIONES.md`. Antes de tocar diseño, lee `docs/GDD.md`.
Si una petición choca con un documento, **pregunta** antes de improvisar.

**Antes de proponer o preguntar cualquier decisión, consulta `docs/DECISIONES.md`:** puede que ya esté hablado. Si lo está, parte de ahí; si crees que conviene cambiarlo, di que ya estaba decidido. En cuanto el autor decida algo, aunque sea provisional, **apúntalo ahí** sin pedir permiso.

## Cómo trabajar con el usuario

- Todo en **español**: conversación, documentación y comentarios. Los identificadores de código van en inglés.
- **No crear ni modificar documentos** (`docs/`, `CLAUDE.md`) sin su ok explícito. Proponer primero y escribir después. Excepción: `docs/DECISIONES.md`, que se mantiene al día siempre.
- **Lo aprobado en un boceto se programa directamente:** toda decisión que el autor ya haya dado por buena en un boceto pasa al juego sin volver a pedir permiso. Solo se pregunta lo que el boceto no enseñaba.
- **Preguntas de una en una**, con opciones y una recomendada (herramienta de preguntas con opciones).
- **Ser didáctico en todas las decisiones de código, sin excepción.** Explicar qué es cada pieza, por qué se elige y qué alternativa se descarta, con ejemplos del propio juego. El usuario quiere aprender. También cuando el código lo escribe un agente: la sesión principal lo explica al presentar el resultado.
- **Honestidad total.** Decir lo que no funciona o no convence, aunque sea una idea del usuario o un trabajo ya hecho, y recomendar con criterio en lugar de enumerar opciones sin opinión.
- El usuario es el autor del diseño: ideas propias (clientes, eventos, dolencias de Pansín) se proponen como *idea* y no se dan por decididas.

## Reglas que no se rompen

1. **Arquitectura en capas:** `src/core` es lógica pura y **nunca importa Phaser**. La presentación usa el core, nunca al revés (ESPECIFICACIONES §4).
2. **TDD** en `src/core` y en `microgames/*/logic.ts`: primero el test que falla (§10).
3. **Nada de `Math.random()` ni del tiempo real** en la lógica: se usan el RNG con semilla (`core/rng.ts`) y el reloj simulado (`core/clock.ts`).
4. **Microjuegos:** se crean **copiando la plantilla** `src/microgames/_plantilla/` (§6.1). Cumplen el contrato (§6), solo tocan su carpeta, dibujan solo en `ctx.area` y pasan el test de contrato.
5. **Entrada abstracta:** nada de leer teclas ni eventos del navegador directamente; se usa el `InputManager` (§3.1).
6. **Medidas en píxeles de juego:** 960×540, dibujado al doble (1920×1080). Los sprites se guardan al doble de su tamaño y nunca se amplían por encima (§3).
7. **Textos visibles** en `src/i18n/es.ts`; **valores de equilibrio** en `src/config.ts`.
8. **Licencias:** todo asset externo se anota en `CREDITOS.md` en el mismo commit en que se añade.
9. **Terminado** significa cumplir la definición de terminado de ESPECIFICACIONES §11.

## Comandos

```bash
# Convertir un personaje a cómic retro (ficha en tools/personajes/<nombre>.mjs)
node tools/comic.mjs <nombre>

# Cuando exista el esqueleto (hito 0):
npm run dev        # servidor de desarrollo
npm test           # tests unitarios (Vitest)
npm run test:e2e   # contrato de microjuegos, bot y humo (Playwright)
npm run build      # versión final
```

## Estado actual

- **Fase:** hito 0 (esqueleto). Tareas, dependencias y estado en `docs/PLAN.md`: **es la fuente de verdad del progreso**; actualízala al cambiar el estado de una tarea.
- **Repositorio:** rama principal `main`, remoto `origin` (GitHub, privado). El push lo hace siempre el autor.

## Notas

- `ref/personajes/pansin.png` es el original de Pansín y la referencia de estilo de todos los personajes. El sprite sale de `ref/personajes/pansin_maestro.jpeg`.
