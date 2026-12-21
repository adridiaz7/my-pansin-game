# GDD — Pansín (documento de diseño del juego)

> Qué es el juego y cómo se juega. Lo técnico está en `docs/ESPECIFICACIONES.md`; el estilo, en `docs/GUIA-ARTE.md`.
> Los números marcados con **(ajustable)** son valores iniciales que se afinarán probando el juego.
> Lo marcado como **Idea** no está decidido.

---

## 1. Visión

**Resumen:** eres el aprendiz de Pansín, un panadero con diarrea explosiva aguda que se pasa media vida en el baño.
Mientras él no está, atiendes a una clientela estrafalaria resolviendo sus pedidos con microjuegos rápidos.
Tienes una semana para reunir el dinero del rescate de su amada, secuestrada por una banda rival.

**Pilares** (toda decisión de diseño se mide contra ellos):
1. **Agobio divertido.** Muchas cosas a la vez y el caos da risa, no rabia.
2. **Satisfacción de hacerlo perfecto.** Siempre se puede hacer mejor, más rápido y con más propina.
3. **Risa por lo absurdo.** Clientes rarísimos, pedidos imposibles y un jefe con problemas intestinales.
4. **Rápido y rejugable.** Partidas de 5–8 minutos, y ninguna jornada igual a otra.

**Referencias de género** (por su mecánica, no por su contenido):
- Gestión del tiempo en cocinas caóticas, pero sin que el personaje se mueva.
- Microjuegos fulgurantes de una sola instrucción.
- Juegos de ritmo, aplicados de forma sutil.

**Ambiente:** fantasía absurda. Una panadería en un mundo donde cualquier cosa puede entrar por la puerta.

**Público:** amigos y familia, jugadores y no jugadores. Quizá se publique más adelante.

---

## 2. Historia

- **Pansín** es el dueño de la panadería. Sufre **diarrea explosiva aguda**, entre otras dolencias que se irán sumando (ver §9.2), y pasa mucho tiempo en el baño. Por eso contrata a un **aprendiz**: el jugador.
- Una **banda criminal** ha secuestrado a la **amada de Pansín**. Exigen un rescate en **7 días**.
- La única forma de reunir el dinero es que la panadería funcione. Si la **reputación** baja, se gana menos dinero.
- Cada día Pansín marca un objetivo, comenta el servicio (cuando no está en el baño) y evalúa al aprendiz al cierre.

### 2.1 Finales
El final lo decide el **dinero total reunido** al terminar el día 7 frente al rescate exigido **(umbrales ajustables)**:

| Final | Condición | Resumen |
|---|---|---|
| **Rescate completo** | ≥ 100 % del rescate | Pansín recupera a su amada. |
| **Rescate parcial** | 60–99 % | Desenlace agridulce o cómico (*Idea:* la banda devuelve a la amada "por partes": primero el sombrero…). |
| **Rescate fallido** | < 60 % | No la recuperan. Final triste, contado con humor. |

**Objetivo de equilibrio:** los tres finales deben poder conseguirse. Un jugador medio en su primera partida debería quedar cerca del rescate parcial.

---

## 3. Modos de juego

| Modo | Descripción | Fase |
|---|---|---|
| **Historia** | 7 días con objetivo, progresión, mejoras y final. | 1 (empezando por el día 1) |
| **Infinito** | Una jornada sin fin que se acelera hasta que la reputación llega a 0. Se juega por récord. | 2 |
| **Reto diario** | Misma semilla para todos cada día, para compararse con los amigos. | Más adelante |

---

## 4. Bucle de una jornada

```
Pansín da el objetivo  →  Servicio (clientes + microjuegos + eventos)  →  Hora de cierre
→  Pedido especial (microjuego jefe)  →  Evaluación de Pansín  →  Elegir mejora  →  Siguiente día
```

1. **Inicio.** Pansín presenta el **objetivo del día** en una o dos frases (por ejemplo: "Gana 200 monedas", "Que no se vaya ningún niño enfadado", "Sobrevive a la hora punta").
2. **Servicio.**
   - Llegan clientes, cada uno con su **pedido** y su **paciencia**.
   - En el mostrador hay **un único cliente**, el que se atiende. El resto espera en una **cola visible** que muestra su paciencia en la cara.
   - A partir del día 3, el jugador puede **tocar a un cliente de la cola para que pase antes** (*idea:* el que estaba primero se mosquea y pierde paciencia más rápido).
   - El pedido se resuelve con su microjuego.
   - Durante el servicio pueden ocurrir **eventos**.
3. **Cierre.**
   - El día tiene **objetivo + hora de cierre**.
   - Se cumple el objetivo antes del cierre: día superado. Llega la hora de cierre sin cumplirlo: día fallido.
   - En ambos casos se juega el **pedido especial**, que da dinero extra.
4. **Evaluación.** Pansín puntúa el día (de 1 a 3 estrellas, o una nota absurda) y anota el dinero aportado al rescate.
5. **Mejora.** Se ofrecen **3 mejoras al azar** y se compra una con el dinero ganado (ver §8.1).

**Duración de un día:** de 5 a 8 minutos de servicio, más el pedido especial **(ajustable)**. Hay que probarlo para que no se haga pesado; es preferible quedarse corto.

**Un día fallido no termina la partida.** La historia continúa: fallar solo significa menos dinero para el rescate.

---

## 5. Clientes

### 5.1 Paciencia y expresión
- Cada cliente tiene una **barra de paciencia** que baja con el tiempo, **también mientras se juega el microjuego de otro cliente**.
- La paciencia se lee en su **cara**, que cambia por código sobre una única imagen (GUIA-ARTE §4.2), con tres estados **(umbrales ajustables por tipo)**:

| Estado | Paciencia | Cara | Refuerzo por código |
|---|---|---|---|
| **Tranquilo** | > 60 % | Expresión neutra o amable | Respiración lenta |
| **Alterado** | 30–60 % | Cejas fruncidas y boca hacia abajo | Respiración rápida, gota de sudor, golpecitos con el pie |
| **Enfadado** | < 30 % | Cejas gruesas y boca gritando | Cara enrojecida, temblor, humo por las orejas, balbuceo grave |

- Si la paciencia llega a 0, el cliente **se marcha enfadado** y baja la **reputación**.

### 5.2 Cómo piden
Tres capas, para que se entienda al instante y tenga gracia:
1. **Bocadillo con dibujo** del producto. Es lo único imprescindible para jugar.
2. **Balbuceo** con voz propia del tipo de cliente (tono y velocidad).
3. **Una frase corta** absurda o graciosa (opcional, sin texto largo).

### 5.3 Fallar un pedido
- Al fallar el microjuego, el cliente pierde paciencia y, según su tipo, permite **reintentos**:
  - Clientes **pacientes**: hasta **3 intentos**.
  - Clientes **impacientes**: **ningún reintento**. Fallar significa que se va.
  - Los intermedios, según su tipo (de 0 a 3).
- Cada reintento resta paciencia **(ajustable)**.

### 5.4 Tipos de cliente
Lista cerrada de **9 tipos**. Cada uno altera una parte distinta del juego. La paciencia y los reintentos son **ajustables**.

| Tipo | Paciencia | Reintentos | Regla especial | Qué altera |
|---|---|---|---|---|
| **Abuela** | Alta | 3 | Cambia de pedido a mitad de la espera. | Pedido |
| **Niño** | Muy baja | 0 | Si se va, la reputación cae el doble; si sale contento, da propina extra. | Reputación |
| **Obrero con prisa** | Baja | 1 | Hace un pedido compuesto, pero paga más. | Pedido y dinero |
| **Pirata** | Media | 1 | Si se enfada no baja la reputación: **roba monedas del bote**. | Dinero |
| **Caballero con armadura** | Alta | 2 | Tarda mucho en decir qué quiere (el bocadillo aparece despacio), pero **paga en oro (×2)**. | Dinero y tiempo |
| **Payaso** | Media | 2 | Mientras haces su pedido, **hace bromas que distraen en pantalla**: confeti, bocina, una tarta que vuela. | Microjuego |
| **Baguette con patas** | Media | 1 | Viene a comprar baguettes (¿?). Es muy dramática: si fallas, llora migas y **la reputación cae mucho**. | Reputación |
| **3 niños en una gabardina** | Media | 1 | Se hacen pasar por un señor. Si se enfada, **se desmonta en 3 niños impacientes** que vuelven a la cola. | Cola |
| **Viajero del tiempo** | Baja (llega ya enfadado) | 0 | Viene enfadado "porque en el futuro tardaste". Si se le atiende **muy rápido**, se calma y deja una **propina enorme**. | Dinero y tiempo |

**Desbloqueo:** los tipos van apareciendo a lo largo de la semana, uno o dos nuevos por día (orden por definir con la curva de §8.3).

### 5.5 Clientes estrella
- **Concepto fusionado:** los clientes estrella son **personajes con nombre** que vuelven a lo largo de la semana y que, al aparecer, **activan un efecto especial** (lo que antes se llamaba "visita especial"). Cada aparición puede hacer avanzar la historia.
- **Estarán inspirados en amigos y conocidos del autor.** Se diseñarán al final del proyecto.
- Ideas de efectos reutilizables para entonces:
  - **Vigilancia:** cada fallo cuenta doble, pero hay un bonus si no fallas nada.
  - **Pedido único sin reintentos:** si lo bordas, la reputación se dispara.
  - **Cobro de adelanto:** si el pedido no es perfecto, se lleva monedas.
  - **Bonus de moral.**

---

## 6. Microjuegos

### 6.1 Principios
- **Una instrucción** de 1 a 3 palabras ("¡AMASA!", "¡CÓBRALE!").
- **Cada pedido tiene su microjuego**, con **variantes** en cada aparición (dirección, obstáculos, aspecto, cantidad). Así el jugador lo domina sin que se repita.
- **Duración variable según el pedido:** pedidos sencillos de 3–5 s, elaborados de 6–10 s y el especial de 15–30 s **(ajustable)**.
- **Temática:** panadería, más **absurdos** traídos por clientes y eventos.
- **Controles:** todo se juega con puntero (ratón o toque). Algunos usan además la acción de machacar (Espacio, o el botón táctil fijo en móvil).
- **Ritmo sutil:** la música y las animaciones van al compás. Solo algunos microjuegos piden pulsar a ritmo.
- **Pantalla:** el microjuego se juega **sobre el mostrador** y ocupa la mayor parte. **El cliente atendido y la cola siguen visibles** arriba, sin moverse (ver §11).

### 6.2 Dificultad
Tres niveles por microjuego: más velocidad, menos margen y más distracciones. El nivel sube según el día, la velocidad de la jornada, el tipo de cliente y los eventos.

### 6.3 Pedido especial (microjuego jefe)
- Al cierre de cada día, un pedido grande y elaborado; por ejemplo, la tarta de boda.
- Encadena o combina mecánicas que ya se han visto ese día.
- Da dinero extra y puede salvar un día flojo.

### 6.4 Banco de ideas (sin decidir)

**Panadería**
| Microjuego | Mecánica | Acción de botón |
|---|---|---|
| Hornear | Sacar el pan en el punto justo de color | No |
| Amasar | Machacar para dar forma a la masa | Sí |
| Cortar la baguette | Trazar cortes siguiendo marcas | No |
| Cobrar | Arrastrar las monedas justas del cambio | No |
| Decorar la tarta | Seguir un trazo con el dedo o el ratón | No |
| Empaquetar | Encajar piezas en la caja | No |
| Servir café | Parar el chorro en la línea | No |
| Espolvorear azúcar | Agitar sobre la zona correcta | Sí |

**Absurdos**
| Microjuego | Mecánica | Acción de botón |
|---|---|---|
| Espantar la paloma | Tocarla antes de que pique el pan | No |
| Las gafas de la abuela | Encontrarlas en un escenario lleno de cosas | No |
| Aguantar la puerta del baño | Machacar mientras Pansín grita dentro | Sí |
| Rellenar la mula | Darle croissants a un cliente que es un caballo | No |

### 6.5 Fases
- **Fase 1:** bucle completo con **3–4 microjuegos** pulidos para validar que es divertido.
- **Fase 2:** ampliar a **10 o más** en paralelo con agentes, usando el contrato ya probado.

---

## 7. Reputación, dinero y castigos

### 7.1 Reputación
- Barra visible. Si llega a **0**, el día acaba en el acto como fallido.
- **Sube** con clientes que se van contentos, rachas sin fallos y pedidos especiales.
- **Baja** con clientes que se van enfadados y fallos.
- Se arrastra parcialmente entre días **(ajustable)**.

### 7.2 Dinero
- Cada pedido tiene un precio base.
- **Multiplicador por reputación:** con reputación alta se cobra más, y con baja, menos (por ejemplo, de ×0,5 a ×1,5, **ajustable**).
- **Propinas** por rapidez, por hacerlo perfecto o por el tipo de cliente.
- **Un único bote:** el dinero de las mejoras sale del mismo bote que el del rescate. Gestionarlo es tarea del jugador: invertir en mejoras le ayuda a ganar más en los días siguientes, pero cada moneda gastada deja de contar para el rescate.
- Al final del día 7 se suma lo que quede en el bote y eso decide el final (§2.1).

### 7.3 Castigos justos
Un castigo debe sentirse **merecido**. La pérdida de reputación se modula según:
- **El momento de la jornada:** se castiga menos al principio, mientras el jugador entra en calor.
- **El cliente:** la ira de un niño pesa más; la de alguien que ya llegó enfadado, menos.
- **El evento:** durante un apagón o un sabotaje absurdo, los fallos castigan menos.

---

## 8. Progresión

### 8.1 Mejoras (estilo roguelite)
- Al final de cada día se ofrecen **3 mejoras al azar** y se paga una con dinero.
- Son mejoras **útiles**, no cosméticas. **Ideas:**
  - Horno rápido.
  - Café para la cola (más paciencia).
  - Delantal de la suerte (un reintento extra).
  - Campanilla (avisa del cliente que está a punto de irse).
  - Rollo de papel extra (Pansín pasa menos tiempo en el baño).

### 8.2 Desbloqueos
A lo largo de los 7 días se desbloquean **microjuegos**, **clientes**, **recetas** y **mecánicas**.

### 8.3 Curva de la semana (propuesta)

| Día | Novedades |
|---|---|
| 1 | Cola estricta (por orden de llegada), 3 microjuegos básicos y clientes sencillos. Sirve de tutorial jugando, sin textos. |
| 2 | Nuevos tipos de cliente con reglas. Primer evento positivo. |
| 3 | **Cola elegible:** se puede hacer pasar antes a un cliente de la cola. Hora punta. |
| 4 | **Tareas en segundo plano** (el horno, que se quema si te olvidas). Primer sabotaje absurdo. |
| 5 | **Pedidos compuestos.** Primer cliente "estrella" ligado a la historia. |
| 6 | **Colas más largas y clientes que se cuelan solos.** Aparición importante de un cliente estrella. |
| 7 | Día final: todo mezclado, velocidad alta y el pedido especial más grande. Se paga el rescate. |

### 8.4 Dificultad
Sube por **velocidad** (música y microjuegos), **pedidos más complejos** (variantes difíciles y compuestos) y **eventos**.

---

## 9. Eventos

### 9.1 Tipos
| Tipo | Ejemplos |
|---|---|
| **Hora punta** | Llegan clientes en avalancha durante 30–60 s. |
| **Sabotajes absurdos** | Ver §9.1.1. |
| **Eventos positivos** | Ver §9.1.2. |
| **Clientes estrella** | Sus apariciones funcionan como eventos (ver §5.5). |

#### 9.1.1 Sabotajes absurdos
| Sabotaje | Efecto |
|---|---|
| **Apagón** | Solo se ve un círculo de luz alrededor del dedo o del ratón, como una linterna. |
| **Invasión de palomas** | Las palomas cruzan la pantalla tapando el microjuego. Tocarlas las espanta, pero hace perder tiempo. |
| **Explosión de harina** | Una nube blanca cubre la pantalla y hay que frotar para limpiarla. |
| **Mundo espejo** | Los controles se invierten de izquierda a derecha. |

Durante un sabotaje, los fallos castigan menos (§7.3).

#### 9.1.2 Eventos positivos
| Evento | Efecto |
|---|---|
| **Pansín inspirado** | Pansín sale del baño como nuevo y ayuda: durante 30 s todos los microjuegos son más fáciles. |
| **Pedo milagroso** | Pansín suelta un gas tan épico que la cola sale volando… y vuelve con la paciencia al máximo. |
| **Dios del Pan** | Desciende entre nubes de harina y regala cámara lenta: 15 s de microjuegos a media velocidad. |

### 9.2 Dolencias de Pansín (eventos de historia)
Pansín irá sumando dolencias. Cada una puede ser un evento o un modificador:
- **Diarrea explosiva aguda:** Pansín corre al baño. Mientras está dentro no comenta y llegan... ruidos. *Idea:* microjuego absurdo de aguantar la puerta.
- *(Lista abierta: el autor irá añadiendo más.)*

---

## 10. Pansín como personaje

| Papel | Cuándo |
|---|---|
| **Da los objetivos** | Al inicio de cada día. |
| **Comenta en directo** | Durante el servicio, de vez en cuando: aparece en persona o grita desde el baño (ver §10.1). |
| **Evalúa el día** | Al cierre: nota, dinero del rescate y oferta de mejoras. |
| **Protagoniza eventos** | Sus dolencias, sus visitas y sus pedidos propios. |

### 10.1 Pansín como termómetro del día
Pansín **no está siempre en pantalla**. Sus intervenciones dan vida a la tienda y dicen cómo va el día sin añadir interfaz.

| Motivo | Ejemplo de reacción |
|---|---|
| Se han perdido varios clientes | Regaña al aprendiz |
| Racha de aciertos | Felicita, a su manera |
| Reputación baja | Se agobia |
| Ninguno en especial | Suelta una frase absurda |

- **Dos formas, alternadas al azar:** aparece en persona o se le oye gritar desde el baño, sin verlo.
- **El azar elige la forma y la frase, no el motivo:** si regaña, es porque algo ha ido mal. Las frases absurdas son la excepción.
- **Pausa mínima entre intervenciones (ajustable)**, para que no canse. Los eventos tienen prioridad.
- **Nunca tapa el microjuego** ni la cara de un cliente.

---

## 11. Presentación

- **Vista:** frontal, desde detrás del mostrador, con los clientes de cara al jugador.
- **Pantalla:** 960×540 (medidas en ESPECIFICACIONES §3.2).
  - **Arriba, la cola:** los clientes se agolpan tras el mostrador, siempre visibles y nunca en viñetas. El mostrador les tapa las piernas.
  - **Abajo, el mostrador:** entre pedidos se ven las manos del aprendiz. Al atender, el microjuego se abre encima y la cola no se mueve.
  - **Hora punta:** asoma una segunda fila de clientes por detrás.
- **Interfaz mínima con información bajo demanda:**
  - Siempre visibles: la paciencia (la cara de cada cliente) y la reputación.
  - El resto aparece cuando cambia ("+5 🪙" flotando) o en pausa: dinero, objetivo y hora.
- **Música:**
  - **Capas dinámicas:** la misma canción suma instrumentos según la presión.
  - **Temas por situación:** día normal, hora punta, eventos, pedido especial y Pansín en el baño.
  - Tempo al compás de la intensidad.
- **Sonido:** balbuceo propio para cada tipo de cliente y para Pansín, y efectos con variación de tono.
- **Textos:** siempre cortos. Nada de tutoriales que haya que leer: se aprende jugando.

---

## 12. Fuera de alcance

- Textos o diálogos largos.
- Microtransacciones y anuncios.
- Movimiento del personaje del jugador.
- Modo vertical en móvil.

---

## 13. Preguntas abiertas

| Tema | Pregunta |
|---|---|
| Duración | Duración exacta del día (5–8 min) y cifra del rescate: se ajustan probando. |
| Reputación | ¿Cuánta se arrastra de un día al siguiente? |
| Finales | Contenido concreto de cada final. ¿Rescate parcial cómico? |
| Clientes | Orden de desbloqueo de los 9 tipos a lo largo de la semana. |
| Clientes estrella | Diseño de los personajes inspirados en amigos y conocidos (al final del proyecto). |
| Microjuegos | Selección de los 3–4 de la fase 1. |
| Pansín | Resto de dolencias. |
| Aprendiz | ¿Se ve al jugador? ¿Tiene nombre o aspecto? |
