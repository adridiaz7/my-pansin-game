---
name: nueva-dimension
description: Crear una dimensión nueva del modo infinito de Pansin, de la ficha a la partida probada. Úsala cuando el autor quiera empezar, continuar o revisar una dimensión, su jefe, sus esbirros o su medalla.
---

# Crear una dimensión del modo infinito

La sigue la **sesión principal, con el autor**: una dimensión está llena de decisiones suyas, y un agente no puede preguntarle. A los agentes se les encarga lo mecánico, ya decidido.

## Antes de empezar

1. Lee «Estructura de todas las dimensiones» en `docs/INFINITO.md`: qué es común y qué se rellena.
2. Lee `docs/DECISIONES.md` y `docs/JEFES_INFINITO.md`, por si ya hay algo hablado.
3. Mira si la dimensión está a medias: sigue donde se quedó.

## Orden de trabajo

Cada paso lleva su boceto en `bocetos/`. Lo que el autor apruebe se programa directamente; solo se pregunta lo que el boceto no enseñaba. Las preguntas, de una en una y con una recomendada.

Cada paso, con su boceto; lo aprobado se programa directamente.

1. **Ficha:** rellenar la tabla de arriba. Sin ella no se dibuja nada.
2. **Jefe:** aspecto, juego y derrota. Es lo que más pesa y de donde sale lo demás: su acecho, su entrada, su medalla.
3. **Lugar:** cielo, mostrador, lo que pulula y el accesorio de los clientes.
4. **Esbirros** y su microjuego.
5. **Acecho y entrada** del jefe.
6. **Medalla y poder.**
7. **Sonido** y repaso de una partida entera.

Apunta cada decisión en `docs/DECISIONES.md` en cuanto la tome.

## Qué se puede encargar

| Encargo | Agente |
|---|---|
| El microjuego de los esbirros, con la ficha cerrada | `microgame-dev` |
| Pasar los dibujos a cómic y sacarlos a su tamaño | `art-pipeline` |
| Pasar las pruebas y revisar capturas | `qa-tester` |

Solo si el autor lo pide o lo aprueba. Las imágenes nuevas se piden a Gemini con su permiso, pocas y de una en una; los prompts van en `docs/`, como los de la primera.

## Lo aprendido con la primera

- **Nada de recortes pegados:** si dos cosas se tocan, se piden dibujadas juntas.
- **Una sola presentación del jefe,** y que su última imagen encaje con la primera de su juego.
- **Lo que solo se mira no gasta paciencia.** Si no, la partida se ahoga.
- **Casi siempre pasa algo mientras se está en un microjuego:** lo que haya que enseñar, que espere a que acabe.
- **Mide en tiempo real:** las pruebas con tiempo simulado no ven los tirones.

## Antes de darla por terminada

- [ ] Sirve de **primera dimensión**, con el tutorial incluido, y también de cuarta.
- [ ] Se distingue de las demás en una sola captura.
- [ ] El color de la cara se ve siempre, lleven lo que lleven.
- [ ] El váter y Ventosín siguen a la vista, también con el jefe.
- [ ] El jefe se presenta una vez, y al repetir hay versión corta.
- [ ] Tras perder con el jefe no hay que tocar nada para volver a empezar.
- [ ] Las escenas que solo se miran no gastan la paciencia de la cola.
- [ ] Hay una dirección de prueba para cada momento (`?infinito=acecho`, `jefe`, `fuerza`...).

## Por dentro

Dónde vive hoy cada pieza de la espacial, para saber qué copiar:

| Pieza | Archivo |
|---|---|
| Reglas comunes (no se tocan) | `src/core/infinite/` |
| Cielo, mostrador y lo que flota | `src/ui/infinite/SpaceBackdrop.ts` |
| Accesorio de los clientes | `src/ui/infinite/fishbowl.ts` y `QueueTags.ts` |
| Microjuego de los esbirros | `src/microgames/devolver/` |
| Acecho | `src/ui/infinite/stalker.ts` y `StalkView.ts` |
| Entrada del jefe | `src/ui/infinite/arrivalTimeline.ts` y `ArrivalView.ts` |
| Juego del jefe | `src/microgames/duelo/` |
| Medalla y poder | `src/ui/infinite/forceTimeline.ts` y `ForceView.ts` |

**Pendiente antes de la segunda:** hoy `InfiniteScene.ts` usa las piezas de la espacial directamente, y el pedo lleva a esta misma dimensión. Habrá que juntarlas en una ficha por dimensión, de modo que la escena reciba la que toque. Es un cambio de orden interno: no se ve jugando.
