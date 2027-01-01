# Memoria del proyecto — Pansin's Shitty Bakery

> Recordatorio de **cómo se hizo** el juego: tecnologías, metodología, diseño, versionado y trabajo con agentes.
> Es una foto del **27 de diciembre de 2026** (commit `9885e98`) y no manda sobre nada: las reglas vigentes están en
> `ESPECIFICACIONES.md`, `GDD.md`, `GUIA-ARTE.md` y `PLAN.md`.

## 1. En pocas palabras

Juego de navegador con estilo de cómic retro. Eres el aprendiz de Pansin, un panadero con diarrea explosiva aguda, y
tienes siete días para reunir el rescate de su amada a base de microjuegos rápidos.

Es un proyecto personal y no comercial. El objetivo de fondo era **aprender a orquestar agentes** divirtiéndose.

| Dato | Valor |
|---|---|
| Duración | Del 21 al 27 de diciembre de 2026 |
| Commits en `main` | 472, de los que 85 son fusiones |
| Microjuegos | 29, más un juego largo para cada uno de los 7 jefes |
| Código en `src/` | Unas 83.500 líneas en 503 archivos, con sus tests unitarios |
| Imágenes del juego | 403 archivos `.webp` |
| Pruebas | 2194 unitarias y 484 de navegador |

## 2. Tecnologías

| Área | Elección | Por qué |
|---|---|---|
| Lenguaje | TypeScript 6 en modo estricto | Los acuerdos entre piezas se escriben como tipos: si un agente los incumple, no compila |
| Motor | Phaser 4.3.0 | Da hechas las escenas, las animaciones, el sonido y la entrada |
| Desarrollo y versión final | Vite 8 | Recarga al instante y genera archivos estáticos, sin servidor propio |
| Tests de lógica | Vitest 5 | Miles de pruebas rápidas sin abrir el navegador |
| Tests de navegador | Playwright con Chromium | Un bot juega de verdad y se guardan capturas |
| Calidad | ESLint y Prettier | Un *hook* da formato a cada archivo que edita Claude |
| Imágenes | Gemini, `sharp` y `tools/comic.mjs` | La IA dibuja y el script unifica el estilo |
| Efectos y voces | ZzFX, Pink Trombone y Web Audio | Sonidos generados por código; las voces son balbuceos de una garganta simulada |
| Grabaciones y música | Freesound y Kevin MacLeod | Con autor y licencia en `CREDITOS.md` |
| Letras | Ranchers y Baloo 2 | Una para gritar y otra para leer |
| Guardado | `localStorage` | Un solo jugador y pocos datos: no hace falta base de datos |

## 3. Arquitectura: las ideas que sostienen el resto

1. **La lógica no sabe que hay gráficos.** `src/core` decide (paciencia, dinero, cola, finales) y nunca importa Phaser;
   las escenas solo pintan. Así se puede probar un día entero sin abrir el navegador.
2. **Nada de azar ni de hora real en la lógica.** El azar lleva semilla y el reloj es simulado. Una partida se puede
   repetir exacta, y un test avanza 30 segundos de golpe.
3. **Un contrato para todos los microjuegos.** Todos cumplen la misma interfaz y nacen de `src/microgames/_plantilla/`.
   Es lo que permitió hacer varios a la vez sin que se pisaran.
4. **Entrada abstracta.** Los juegos reciben «pulsar» o «mover», no teclas. Sirve igual para ratón, móvil y bot.
5. **Lo ajustable, en un sitio.** Los textos, en `src/i18n/es.ts`; el equilibrio, en `src/config.ts`.

## 4. Ideación y diseño

**1. Entrevista antes que código.** El diseño salió de una batería de 40 preguntas sobre sensaciones, público, bucle,
clientes, dificultad e historia. Las respuestas pasaron al GDD, y las otras decisiones, a las especificaciones y la guía
de arte. El primer commit del repositorio son documentos, no código.

**2. Cuatro pilares para decidir.** Agobio divertido, satisfacción de hacerlo perfecto, risa por lo absurdo, y rápido y
rejugable.

**3. Jugar, apuntar y corregir.** Los cambios más importantes salieron de partidas, no de los documentos:

| Lo que se vio | Lo que se cambió |
|---|---|
| El pixel art no era el estilo buscado | Cómic retro desde el día 22, antes de hacer los microjuegos, para no rehacerlos |
| El primer día divertía, pero se repetía | Tandas sucesivas de microjuegos, hasta 29, con imprevistos absurdos |
| Tras cumplir el objetivo, el día sobraba | Servicio de 3 minutos, racha y un jefe al cierre |
| El jefe parecía un cliente más | Cada uno con su mundo, su voz, su música y un juego propio en tres fases |
| La dificultad se quedaba corta al dominarlo | El ritmo sube con los pedidos perfectos y baja al fallar |
| Pansin volvía al váter de golpe tras las viñetas | Se queda en el mostrador |

**4. Elegir comparando.** Para los sonidos, las voces y la música se hicieron «mesas»: páginas para escuchar las opciones
y marcar favoritas. Decidir así es más fiable que hacerlo leyendo una descripción.

**5. También se descartó.** La estatua que se deformaba al fallar se programó y se deshizo; las mejoras entre días se
aplazaron; las voces letra a letra se probaron y no se quedaron.

### Cómo se hace una imagen

```
prompt (PROMPTS.md) → Gemini → ref/ → ficha en tools/ → comic.mjs → assets/ → revisión a ojo
```

La **ficha** guarda los ajustes de cada imagen. Si algo sale mal se corrige la ficha y se regenera, en lugar de retocar
el dibujo a mano y perder el arreglo la próxima vez. De cada cliente se dibuja **una sola cara tranquila**: el script
añade el enfado.

## 5. Metodología

- **Documentos como fuente de verdad.** Cada tema vive en un solo documento, y si una petición choca con él, se pregunta.
- **Planificación en oleadas.** Solo se detalla el hito actual; el siguiente se concreta con lo aprendido al jugar.
- **TDD en la lógica.** Primero el test que falla y después el código que lo hace pasar.
- **Una prueba para todos.** El test de contrato recorre cada microjuego en sus tres dificultades: se puede ganar, se
  puede perder, no se cuelga y no deja restos.
- **Las máquinas comprueban que funciona; las personas, que divierte.** Ningún test sustituyó a tus partidas.

| Momento | Unitarias | De navegador |
|---|---|---|
| 22 dic, esqueleto terminado | 129 | 47 |
| 24 dic, primera fusión general | 1033 | 190 |
| 25 dic, cinco juegos de jefe más | 1577 | 307 |
| 27 dic, pulido final | 2194 | 484 |

En la última batería fallaron 4 de las 484 y las cuatro pasaron al repetirlas: dos se corrigieron, porque no esperaban a
que el presidente acabara de hablar, y dos pasaron sin cambios con el ordenador menos cargado.

## 6. Versionado

- **Git con GitHub privado** y una sola rama estable, `main`.
- **Una rama por tarea**, con el nombre `agente/<rol>/<tarea>`, por ejemplo `agente/microgame/hornear`.
- **Un *worktree* por agente en paralelo:** otra carpeta del mismo repositorio, con su propia rama. Dos agentes pueden
  programar a la vez sin tocarse los archivos.
- **Mensajes cortos en español con prefijo:** `feat`, `fix`, `art`, `audio`, `docs`, `test`, `chore`.
- **Los documentos van directos a `main`,** para que no se queden escondidos en una rama.
- **Las fusiones las decides tú y el push lo haces siempre tú.** Claude tiene bloqueados el push y los borrados forzosos.
- **Limpieza final (27 dic):** borradas las ramas viejas, 35 de ellas en GitHub. Solo queda `main`.

## 7. Trabajo con agentes

**El reparto.** Tú diriges y decides. La sesión principal de Claude planifica, encarga, revisa y explica. Los agentes
hacen tareas acotadas y no hablan entre sí: se coordinan con los documentos y los archivos.

| Agente | Se encarga de | Modelo |
|---|---|---|
| `game-designer` | Reglas y equilibrio | Sonnet |
| `core-dev` | Lógica pura, con TDD | Sonnet |
| `microgame-dev` | Un microjuego cada vez, varios en paralelo | Sonnet |
| `presentation-dev` | Escenas, interfaz y pruebas de navegador | Sonnet |
| `art-pipeline` | Convertir imágenes en sprites | Haiku |
| `sound-designer` | Efectos, voces y créditos | Haiku |
| `qa-tester` | Probar e informar, sin arreglar nada | Haiku |

La idea del reparto de modelos es usar el más barato que haga bien cada tarea, y repetir con uno mayor si falla dos veces.

**El ciclo de una tarea:**

```
encargo → plan del agente → tu ok → ejecución → qa-tester → tú fusionas
```

**Lo que funcionó**
- **Contrato y plantilla antes de paralelizar.** Con las reglas escritas, cuatro agentes hicieron cuatro microjuegos a la vez.
- **Carpetas propias por agente.** Casi elimina los conflictos al fusionar.
- **Probar el camino con un piloto.** El juego del escritor fue el primero; después salieron otros cuatro en paralelo.
- **Que quien prueba no sea quien programa.** El `qa-tester` no puede arreglar nada, así que solo puede contarlo.
- **Permisos por escrito.** Lo que no debe pasar está bloqueado en `.claude/settings.json`, no confiado a la memoria.

**Lo que costó**
- **El límite era el ordenador.** Con más de dos navegadores de prueba a la vez se ahoga y aparecen fallos falsos.
- **Lo que no está escrito se pierde.** Los juegos largos de jefe no constaban en el GDD y se llegaron a proponer
  13 fichas sueltas por error.
- **Los documentos envejecen.** Hay que actualizarlos al cerrar cada bloque.
- **Las ramas se acumulan.** Es mejor borrarlas al fusionar que limpiar más de cien al final.

## 8. Lo que queda antes de publicar

- [ ] Jugar una partida entera de principio a fin.
- [ ] Que juegue alguien de fuera: el equilibrio del «jugador medio» es una suposición.
- [ ] Confirmar la licencia de cada grabación de Freesound; en `CREDITOS.md` constan como «sin confirmar».
- [ ] Poner los créditos de la música (CC BY 4.0) a la vista de quien juegue: hoy solo están en `CREDITOS.md`.
- [ ] Revisar las condiciones de uso de las imágenes generadas con IA.
- [ ] Preguntar a los amigos que inspiran a los jefes si les parece bien salir en algo público.
- [ ] Aligerar la versión final: ocupa unos 60 MB y el objetivo de carga inicial es menos de 15 MB. Falta medir cuánto se
      descarga de verdad al empezar.
- [ ] Probarlo en móviles de verdad.
- [ ] Decidir si el día 7 lleva música propia.
- [ ] Poner al día `CLAUDE.md` (dice «hito 0») y `ESPECIFICACIONES.md` (da la letra por pendiente).

## 9. Si empiezas otro proyecto

1. Escribe primero qué quieres que se **sienta** al usarlo, y después qué tecnologías lleva.
2. Haz pronto una versión pequeña y completa, y pruébala antes de añadir cantidad.
3. Decide el estilo visual antes de producir muchas piezas.
4. No paralelices hasta tener un contrato, una plantilla y una prueba común.
5. Reserva tiempo para el pulido: los últimos retoques salieron de jugar, no del plan.
