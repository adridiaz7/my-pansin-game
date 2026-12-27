# GDD — Pansin (documento de diseño del juego)

> Qué es el juego y cómo se juega. Lo técnico está en `docs/ESPECIFICACIONES.md`; el estilo, en `docs/GUIA-ARTE.md`.
> Los números marcados con **(ajustable)** son valores iniciales que se afinarán probando el juego.
> Lo marcado como **Idea** no está decidido.

---

## 1. Visión

**Resumen:** eres el aprendiz de Pansin, un panadero con diarrea explosiva aguda que se pasa media vida en el baño.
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

- **Pansin** es el dueño de la panadería. Sufre **diarrea explosiva aguda**, entre otras dolencias que se irán sumando (ver §9.2), y pasa mucho tiempo en el baño. No busca a nadie: pilla al primer cliente que entra a por una baguette, el jugador, y le obliga a trabajar de **aprendiz**.
- Una **banda criminal** ha secuestrado a la **amada de Pansin**. Exigen un rescate de **2600 monedas** en **7 días**.
- La única forma de reunir el dinero es que la panadería funcione. Si la **reputación** baja, se gana menos dinero.
- Cada día Pansin marca un objetivo, comenta el servicio (cuando no está en el baño) y evalúa al aprendiz al cierre.

### 2.1 Finales
El final lo decide el **dinero total reunido** al terminar el día 7 frente al rescate exigido **(umbrales ajustables)**:

| Final | Condición | Resumen |
|---|---|---|
| **Rescate completo** | ≥ 100 % del rescate | Pansin recupera a su amada. |
| **Rescate parcial** | 60–99 % | Desenlace agridulce o cómico La banda la devuelve "por partes": primero, el zapato. |
| **Rescate fallido** | < 60 % | No la recuperan. Final triste, contado con humor. |

**El rescate es fijo: 2600 monedas** (en pantalla, 26.000.000: todo el dinero se ve multiplicado por 10.000, por la inflación). Todo lo demás (objetivos, paga del jefe, duración del día) se ajusta a esa cifra. La regla: **cumplir justo el objetivo los siete días da el rescate parcial;** para el completo hay que ganar más.

**Objetivo de equilibrio:** los tres finales deben poder conseguirse. Un jugador medio en su primera partida debería quedar cerca del rescate parcial.

**Cómo se cuentan: «Siete noches después».** El espejo de «Anoche» (§2.2): la misma fachada de noche, unos 20 segundos, y después una viñeta con tres frases. Se puede saltar siempre, y desde el menú se vuelve a ver mientras no se borre la partida.

Los tres empiezan igual. Pansin saca el saco a la puerta, le rugen las tripas y corre al baño. Llegan los tres enanos y cuentan el dinero a la vista, moneda a moneda, hasta lo que haya reunido el jugador.

| Final | En la calle | La viñeta | La última broma |
|---|---|---|---|
| **Completo** | La traen a hombros y acaban reventados. Ella grita «¡PANSIIIN!» y él responde «¡YA VOY!»; esta vez **sí** sale | Ella lo coge en brazos al amanecer | «…Espera. Ahora vengo.» |
| **Parcial** | Se van con el saco. Vuelve uno solo, deja una caja con lazo y huye | Pansin mira con amor el zapato que ella perdió en «Anoche» | Una nota: «El resto, a plazos». A lo lejos, ella les grita |
| **Fallido** | «…¿Ya está?». Se van con el saco, empieza a llover y Pansin sale a la calle vacía | Abraza una baguette con lazo y vestido, y una paloma se la come | «Ella tampoco paraba de comer.» |

Las demás frases son provisionales.

**Versión larga** *(aprobada el 2026-12-26, sin hacer)*: antes de la calle, siete estampas rápidas, una por noche, con el bote creciendo y los jefes que hayan salido; Pansin ensaya ante el espejo lo que le dirá a ella; y los enanos cuentan más despacio, hasta que uno se pierde y vuelve a empezar.

### 2.2 Escena de entrada: «Anoche»
Unos 25 segundos, en un solo plano: la fachada de la panadería de noche. Sale entera la primera vez que se abre el juego, acaba en el menú (§2.3) y se puede saltar siempre.

**La idea:** el secuestro se ve desde la calle y en **siluetas**. Se intuye lo que pasa, pero quiénes son lo cuenta después Pansin en la intro.

| Segundo | Qué se ve | Qué se oye o se lee |
|---|---|---|
| 0–3 | La calle con luna. Dos ventanas encendidas: arriba, el dormitorio, con la silueta enorme de la amada; abajo, el baño, con Pansin sentado | Grillos. Cartel: «Anoche» |
| 3–6 | Pansin se encoge y tiembla su ventana | Retortijón y pedo |
| 4–10 | Tres enanos llegan corriendo, trepan por la fachada y se cuelan por la ventana del dormitorio. Uno a uno, asoman sus cabezones | Tres pasitos |
| 10–13 | Se apaga esa luz. A oscuras, estrellitas: los enanos no pueden con ella | Ella: «¡PANSIIIN!» |
| 13–17 | Pansin se levanta de golpe, le rugen las tripas, duda y se vuelve a sentar | «¡YA VOY!», rugido, «…No voy.» bajito y pedo |
| 17–20 | Se abre la puerta y salen los tres con ella a hombros, encantada. Se van por la calle y se le cae un zapato delante de la puerta | Portazo y pasitos a la carrera |
| 20–25 | Silencio. Cae el título sobre la fachada, tablón a tablón, y se queda el menú (§2.3) | Tres golpes |

El **zapato** vuelve en el rescate parcial: es lo primero que devuelven (§2.1).

**Versión larga** *(aprobada el 2026-12-26, sin hacer)*: de 21 a unos 40 segundos.
- **Antes:** Pansin y su amada cenan lentejas a contraluz. Ella le da un beso, él corre al baño y se apaga la cocina.
- **Durante:** los enanos no llegan a la ventana y se suben uno encima de otro. Uno llama al timbre sin querer: «¡OCUPADO!».
- **Después:** Pansin sale tarde, encuentra la carta y mira la calle vacía. Lo rompe un retortijón.

### 2.3 Título y menú principal
**El juego se llama «Pansin's Shitty Bakery»**, en inglés para que sea más absurdo. Pansin va sin tilde: viene de «Pansingluten».

**El título** son tres tablones de madera que caen con peso sobre la fachada:
1. **PANSIN'S:** recto y solemne. Golpe y polvo.
2. **BAKERY:** cae debajo y deja un hueco en medio. Un segundo de silencio: parece un título normal.
3. **SHITTY:** suena la cisterna y cae en el hueco con un pedo en vez de un golpe. Entra torcido, aplasta a los otros dos y se queda colgando de un clavo.

**El menú** es ese mismo plano: la ventana del baño sigue encendida, con Pansin sentado, que de vez en cuando suelta un ruido y tiembla; el zapato, en la puerta. Las opciones son carteles de madera que caen después, más pequeños y rápidos:
- **Historia:** amanece y empieza la intro. Con partida guardada, «Continuar, día N» y «Partida nueva».
- **Infinito:** a la vista, con el cartel «Cerrado por obras» hasta que exista.
- **Ajustes:** dentro del zapato que ella perdió. Al tocarlo salen de él, atados con cordones: sonido y volver a ver «Anoche».

La primera vez se ve la escena entera; las siguientes, un toque y cae el título directamente.

---

## 3. Modos de juego

| Modo | Descripción | Fase |
|---|---|---|
| **Historia** | 7 días con objetivo, progresión y final. | 1 (empezando por el día 1) |
| **Infinito** | Una jornada sin fin que se acelera hasta que la reputación llega a 0. Se juega por récord. | 2 |
| **Reto diario** | Misma semilla para todos cada día, para compararse con los amigos. | Más adelante |

---

## 4. Bucle de una jornada

```
Pansin da el objetivo  →  Servicio (clientes + microjuegos + eventos)  →  Hora de cierre
→  Pedido especial (microjuego jefe)  →  Evaluación de Pansin  →  Siguiente día
```

1. **Inicio.** Pansin presenta el **objetivo del día** en una o dos frases.
   - El principal es siempre **ganar monedas**, y pide más cada día, a la vez que sube la dificultad (§8.4).
   - Del día 2 al 7 hay además un **objetivo secundario** opcional: cumplirlo da monedas y fallarlo no suspende el día. *Ideas:* una racha de 6, 12 pedidos perfectos, 3 imprevistos resueltos o servir a 5 monjas. Se evitan los que se pierden con un solo fallo, como "que no se vaya nadie".
2. **Servicio.**
   - Llegan clientes, cada uno con su **pedido** y su **paciencia**.
   - En el mostrador hay **un único cliente**, el que se atiende. El resto espera en una **cola visible** que muestra su paciencia en la cara.
   - A partir del día 3, el jugador puede **tocar a un cliente de la cola para que pase antes** (*idea:* el que estaba primero se mosquea y pierde paciencia más rápido).
   - El pedido es un **producto** que se prepara al momento, encadenando los microjuegos de su receta (§6.5).
   - Durante el servicio pueden ocurrir **eventos**.
3. **Cierre.**
   - El día tiene **objetivo + hora de cierre**.
   - A la hora de cierre **se corta el servicio**: el microjuego en curso termina solo y los clientes que quedan huyen, porque llega el jefe. No quitan reputación, y lo que quede a medias no se cobra.
   - Cumplir el objetivo no corta el día: desde ahí empieza la **racha** (§7.2). El día termina después del jefe, o en el acto si la reputación llega a 0.
   - Objetivo cumplido al terminar: día superado. Sin cumplirlo, o con la reputación a 0: día fallido.
   - Entonces llega el **jefe** con su pedido especial (§6.3), y lo que paga **cuenta para el objetivo**: puede salvar el día. No viene si la reputación ha llegado a 0.
4. **Evaluación.** Pansin puntúa el día (de 1 a 3 estrellas, o una nota absurda; las tres piden 2,25 veces el objetivo, **ajustable**) y anota el dinero aportado al rescate. El resumen sale escrito en un rollo de papel higiénico; si se supera el día, Pansin aplaude, y si no, llora a hipidos y se suena los mocos.
5. **Mejora** *(aplazada, §8.1)*. Se ofrecen **3 mejoras al azar** y se compra una con el dinero ganado.

**Duración de un día:** 3 minutos de servicio, más el pedido especial **(ajustable)**. El marcador enseña el tiempo que queda y avisa en los últimos 30 segundos. Hay que probarlo para que no se haga pesado; es preferible quedarse corto.

**Un día fallido no termina la partida.** La historia continúa: fallar solo significa menos dinero para el rescate.

---

## 5. Clientes

### 5.1 Paciencia y expresión
- Cada cliente tiene una **barra de paciencia** que baja con el tiempo, **también mientras se juega el microjuego de otro cliente**.
- La paciencia se lee en su **cara**, que cambia por código sobre una única imagen (GUIA-ARTE §4.2), con tres estados **(umbrales ajustables)**:

| Estado | Paciencia | Cara | Refuerzo por código |
|---|---|---|---|
| **Tranquilo** | > 60 % | Expresión neutra o amable | Respiración lenta |
| **Alterado** | 30–60 % | Cejas fruncidas y boca hacia abajo | Respiración rápida, gota de sudor, golpecitos con el pie |
| **Enfadado** | < 30 % | Cejas gruesas y boca gritando | Cara enrojecida, temblor, humo por las orejas, balbuceo grave |

- Si la paciencia llega a 0, el cliente **se marcha enfadado** y baja la **reputación**.

### 5.2 Cómo piden
Tres capas, para que se entienda al instante y tenga gracia:
1. **Bocadillo con dibujo** del producto. Es lo único imprescindible para jugar.
2. **Balbuceo** con voz propia del tipo de cliente: tono, timbre y ritmo base. El ajuste de velocidad es ×1 para todos.
3. **Una frase corta** absurda o graciosa (opcional, sin texto largo).

### 5.3 Fallar un pedido
- Al fallar un paso, **se repite solo ese paso**, no el producto entero. El cliente pierde paciencia y permite un número limitado de **reintentos**, **igual para todos los clientes normales (ajustable)**.
- Si se agotan los reintentos o la paciencia, el cliente se va enfadado.

### 5.4 Clientes normales
Son **skins**: todos se comportan igual y solo cambian su **aspecto**, su **voz**, sus **frases** y su **límite de paciencia (ajustable)**. No tienen reglas especiales; esas se reservan para los clientes estrella (§5.5), para que destaquen.

| Cliente | Paciencia | Hito |
|---|---|---|
| **Abuela** | Alta | 1 |
| **Monja culturista** | Media | 1 |
| **Luchador mexicano jubilado** | Baja: aguanta 40 s **(ajustable)** | 1 |
| **Bailarina, gallina, hámster, rana y váter** | Por definir | 3 |
| **Pirata** | Media | 3 |
| **Payaso** | Media | 3 |
| **Baguette con patas** | Media | 3 |
| **3 niños en una gabardina** | Media | 3 |
| **Obrero con prisa** | Baja | 3 |
| **Viajero del tiempo** | Baja | 3 |
| **Niño** | Muy baja | 3 |

**Segunda ronda** *(elegidos por el autor el 2026-12-24, sin hacer)*. La paciencia y el día están por definir; el grado de absurdo orienta el orden de aparición (§8.3):

| Cliente | Grado | El detalle | Frase |
|---|---|---|---|
| **Funcionaria** | Normal | Trae su propia ventanilla | «Le falta un papel.» |
| **Abuelo de la radio** | Normal | Transistor en la oreja; narra su pedido | «¡Gooool de magdalena!» |
| **Buzo** | Algo absurdo | Escafandra llena de agua, con un pez dentro | «Blub.» |
| **Momia de papel higiénico** | Algo absurdo | Pansin la mira con ojos golosos | «Ni se le ocurra.» |
| **Mago al revés** | Algo absurdo | El conejo saca al mago de la chistera | «Nada por aquí.» |
| **Cantante de ópera** | Algo absurdo | Pide a gritos y se le rompen las gafas | «¡BAAARRAAA!» |
| **Caballero** | Algo absurdo | Armadura de ollas y un colador por yelmo. Paciencia alta | «¿Dragón? No, integral.» |
| **Alien disfrazado de señora** | Muy absurdo | Peluca torcida y tres ojos | «Soy humana normal.» |
| **Centauro al revés** | Muy absurdo | Cabeza de caballo y cuerpo de señor en pijama | «Mi mujer es al contrario.» |
| **Medio señor** | Muy absurdo | Solo la mitad de arriba; la otra hace otra cola | «Ahora viene el resto.» |
| **Dibujo de un niño** | Muy absurdo | Monigote de ceras que ha cobrado vida | «Tengo siete dedos.» |

**Desbloqueo:** los clientes van apareciendo a lo largo de la semana, uno o dos nuevos por día (orden por definir con la curva de §8.3).

### 5.5 Clientes estrella
- **Concepto fusionado:** los clientes estrella son **personajes con nombre** que vuelven a lo largo de la semana y que, al aparecer, **activan un efecto especial** (lo que antes se llamaba "visita especial"). Cada aparición puede hacer avanzar la historia.
- **Los diseña el autor**, inspirados en la apariencia de sus amigos y conocidos: adaptará el prompt general de personaje (GUIA-ARTE) a cada uno y decidirá sus reglas especiales. Se hará al final del proyecto.
- **Hacen de jefe de cada día** (§6.3). Hay siete, uno por día.
- **Son los únicos clientes con reglas propias**, para que destaquen sobre los normales (§5.4).
- Ideas de efectos por si le sirven al autor (ninguna decidida):
  - **Vigilancia:** cada fallo cuenta doble, pero hay un bonus si no fallas nada.
  - **Pedido único sin reintentos:** si lo bordas, la reputación se dispara.
  - **Cobro de adelanto:** si el pedido no es perfecto, se lleva monedas.
  - **Bonus de moral.**
  - **Revancha:** si fallas, exige repetir el microjuego con más dificultad; si ganas, paga el doble.
  - **Cambio de opinión:** cambia de pedido a mitad de la espera.
  - **Ladrón:** si se enfada no baja la reputación, pero roba monedas del bote.
  - **Pago en oro:** tarda mucho en decir qué quiere, pero paga el doble.
  - **Bromista:** distrae en pantalla mientras haces su pedido (confeti, bocina, una tarta que vuela).
  - **Dramático:** si fallas, la reputación cae mucho.
  - **Se desmonta:** si se enfada, se divide en 3 clientes impacientes que vuelven a la cola.
  - **Viajero del tiempo:** llega ya enfadado; si se le atiende muy rápido, deja una propina enorme.

---

## 6. Microjuegos

### 6.1 Principios
- **Una instrucción** de 1 a 3 palabras ("¡AMASA!", "¡CÓBRALE!").
- **Cada pedido es un producto, y cada producto tiene su receta:** de 1 a 3 microjuegos encadenados, siempre los mismos y en el mismo orden (§6.5).
- Cada microjuego tiene **variantes** en cada aparición (dirección, obstáculos, aspecto, cantidad) y **se nota qué producto se prepara**. Así el jugador lo domina sin que se repita.
- **Duración variable según el pedido:** unos 3–4 s por paso y 15–30 s el especial **(ajustable)**.
- **Temática:** panadería, más **absurdos**, que entran como **imprevistos** (§6.7).
- **Controles:** todo se juega con puntero (ratón o toque). Algunos usan además la acción de machacar (Espacio, o el botón táctil fijo en móvil).
- **Ritmo sutil:** la música y las animaciones van al compás. Solo algunos microjuegos piden pulsar a ritmo.
- **Pantalla:** el microjuego se juega **sobre el mostrador** y ocupa la mayor parte. **El cliente atendido y la cola siguen visibles** arriba, sin moverse (ver §11).

### 6.2 Dificultad
Tres niveles por microjuego: más velocidad, menos margen y más distracciones. El nivel sube según el día, la velocidad de la jornada y los eventos.

### 6.3 Pedido especial (el juego del jefe)
A la hora de cierre llega el **jefe del día**: un cliente estrella (§5.5) que pide un **objeto enorme** hecho de trozos.
- **Un solo juego largo por jefe,** en tres fases: se aprende, se complica con su manía y acaba en un final loco. Lo que se acierta va poniendo trozos. *Mientras un jefe no tenga el suyo, encadena pedidos normales: cada paso acertado pone un trozo y, al fallar, se repite.*
- **Sabotaje:** cada jefe tiene **una manía propia**, que complica su juego.
- **Tiempo:** es una contrarreloj de 45 s **(ajustable)**. Si se acaba, paga en proporción a lo que quede en pie.
- **Dinero:** el objeto entero paga 80 monedas **(ajustable)** y cuenta para el objetivo y las estrellas. La racha y la reputación no cambian.
- **En pantalla:** cada jefe te lleva a **su mundo**, para que no se parezca a la tienda. Él ocupa la izquierda, enorme, y reacciona a lo que pasa; a la derecha van su pedido, el tiempo y el microjuego. Mientras se juega no habla, para no cortar el ritmo.

**La persiana** (unos 7 s, se puede saltar): es el paso de la tienda al jefe.
1. El reloj llega a cero, el microjuego se cierra y todos se quedan quietos.
2. Tiembla el suelo y los clientes que quedan salen corriendo.
3. La persiana metálica cae de golpe y tapa la pantalla. Silencio.
4. Tres golpes la abollan.
5. El jefe la abre a su manera y detrás está su mundo.
6. Se presenta en grande, con su nombre y su frase, y pasa a la izquierda.

El **primer día** hay una pausa antes de la persiana: portazo, un momento de silencio y Pansin se asoma de cuerpo entero, como en el tutorial: «Un momento… Aquí falta alguien.».

Al acabar, la persiana vuelve a caer y sale la evaluación del día.

| Jefe | Pide | Manía |
|---|---|---|
| **El presidente de la asociación de vecinos:** joven, vestido de señor mayor (antes, el alcalde; en el código sigue como `alcalde`) | Una estatua suya de chocolate, de 7 trozos | Se la come: un trozo cada 12 s y otro con cada fallo, nunca uno recién puesto **(ajustable)** |
| **El bohemio:** cuarentón alegre y peludo, con bata de leopardo fucsia | Un cubo gigante de pollo frito. No se vende, pero por él se hace la excepción | **La carcajada:** tiembla todo, las cosas se mueven de sitio y vuelan pelos |
| **El escritor:** psicólogo elegante y sereno | Una bellota rellena de crema de caramelo, con tres capas de chocolates distintos | **Escribe personajes** que aparecen en el microjuego y distraen o sabotean |
| **El gigante verde,** con pinzas de juguete por manos, y su compañera bajita, subida a su espalda | Un manual de juego de rol y un dado de 20 caras | **Lanza palomas:** les arranca la cabeza y te las tira |
| **El pirata:** cansado de la vida y siempre fumando | Un canuto enorme y mucho chocolate | **El humo:** tapa la vista y se aparta con la mano; las toses sacuden la pantalla |
| **El informático otaku:** alegre y mofletudo | Un ramen gigante | **Ventanas emergentes** con guiños frikis, sin nombres de marcas, que se cierran con la X |
| **El dormilón:** siempre dormido, en pijama y abrazado a su almohada | Algo que está soñando | **Sueña el pedido:** no lo dice claro y hay que adivinar una parte |

| Jefe | Su mundo | Cómo abre la persiana |
|---|---|---|
| **Presidente** | La asociación de vecinos | Con su llave, despacio y muy digno |
| **Bohemio** | Una aldea de la India, con gente menuda al fondo | Su carcajada la hace vibrar hasta que se cae |
| **Escritor** | Dentro de su novela | Una pluma dibuja una puerta en ella |
| **Gigante** | Una taberna de fantasía | Dos pinzas la rasgan |
| **Pirata** | Un barco entre la niebla | El humo entra por debajo y lo tapa todo |
| **Informático** | Su cuarto a oscuras | «Cargando… 99 %» y se deshace a cuadraditos |
| **Dormilón** | Su sueño entre nubes de masa, con un cruasán por luna | *Idea:* bosteza, se contagia a todos y la persiana cae blanda, como una manta |

**El juego de cada uno** (aprobados por el autor el 2026-12-25):

| Jefe | Juego | Se complica | Final |
|---|---|---|---|
| **Presidente** *(hecho)* | **Esculpir su estatua** a golpes de cincel, donde él ordena | Cambia de opinión y alarga un tenedor para comérsela: manotazo | Tirar de la sábana para inaugurarla |
| **Bohemio** | **Pollo a la fuga:** los trozos saltan de la sartén y se cazan con el cubo | Su carcajada lo hace saltar todo y llena el cubo de pelos, que hay que quitar | Un pollo entero, frito y ofendido, intenta escapar |
| **Escritor** | **Tacha la frase:** lo que escribe se cumple. «Entonces cayó un piano»: hay que tachar «piano» antes del punto | Escribe cada vez más rápido, y con personajes que roban la bellota, cada uno con su dibujo | Escribe «Fin» y hay que añadir «…al» |
| **Gigante** | **Partida de rol:** se lanza un dado enorme y el número decide la prueba; un 1 es una pifia horrible | Tira palomas sin cabeza: se cazan y se le devuelven | Su compañera, harta, hace trampas con el dado para ayudar |
| **Pirata** | **Señales de humo:** él echa el humo y se moldea con el dedo, repasando una silueta de puntos, para pedir chocolate a un barco lejano | El viento deshace los dibujos y su tos añade borrones que hay que limpiar | El otro barco contesta con una señal enorme y obscena, y hay que devolvérsela más grande |
| **Informático** | **Ramen contra ventanas:** echar los ingredientes en orden mientras se cierran avisos | Las ventanas se multiplican y la X huye del dedo | «¿Seguro que quieres ganar?», con los botones cambiados |
| **Dormilón** | **Adivina el sueño:** una silueta borrosa se aclara y se elige entre varios objetos; cuanto antes se acierta, más paga | El sueño mezcla dos cosas, como un cruasán con patas; si se falla, se revuelve | Apagar despertadores para que no abra los ojos |

**Qué día sale cada uno:** el presidente, siempre el día 1; los otros seis se barajan en cada partida, sin repetir. La dificultad depende del día, no del jefe. **Por decidir:** las frases de ganar y perder, y una presentación más épica.

**Frases de entrada**, escritas por el autor. El presidente habla en valenciano:

| Jefe | Frase |
|---|---|
| Presidente | "A vore, xiquet: hui tenim l'aniversari de l'associació de veïns i volia una estàtua de xocolate de mi mateix. Soc molt bon president. Molt bonic. Molt guapo." |
| Bohemio | "Sí, sí, ya sé que esto es una panadería, pero… ¡Hoy es lunes de pechugones! ¡Quiero mis pechugones!" |
| Escritor | "Quiero una bellota muy esotérica. Se clarifica la verdad. La quiero rellena de caramelo. Y ya sabes, Zozar siente, paga al volever." |
| Gigante | "No sé lo que me apetece, pero quiero que sea progresivo y casi inexistente. ¿Qué dices tú, cari? Bah, tiraré dado de veinte, a ver qué toca." |
| Pirata | "Tengo un hambre que alucinas pepinillos. Ponme todo lo que tengas mientras me lío el canuto. Voy a pegar una digievolución que flotas." |
| Informático | "Me he hecho daño en la espalda y no puedo jugar a pádel, así que me voy a llevar un ramen doble to pa mí." |
| Dormilón | "Me he quedado sin ideas para poner aquí. Me da pereza pensar. Ya te imaginas el resto, dormilón, tal… Ale." |

**Al ganar y al perder**, de momento solo las del presidente:

| Cuándo | Frase |
|---|---|
| Al ganar | "Soy yo. Qué guapo. Póngala en la plaza, si llega." |
| Al perder | "Me ha sabido a poco. Como su servicio." |

### 6.4 Banco de ideas (sin decidir)
De la lluvia de ideas del 2026-12-24, lo que **no se ha elegido de momento**. Lo elegido está en §6.5 y §6.7.

| Absurdo | Ideas |
|---|---|
| **Normal con un punto raro** | Estirar la masa con el rodillo · Trenzar el pan · Lanzar la pizza al horno con la pala · Cascar huevos · Batir claras en círculos · Voltear tortitas · Atar la caja con cordel · Llevar la tarta sin rozar los trastos · Repetir la comanda de la abuela en orden · Encender las velas antes de quemarse |
| **Raro** | Cazar la dentadura fugitiva · Arrullar al hámster insomne · Depilar la masa con cera · Acariciar a la gallina hasta que ponga · Copiar la pose de la monja · Desatascar al cliente váter · Recuperar el bollo de la lengua de la rana · Provocar el estornudo de la abuela y apartar la tarta |
| **Muy absurdo** | Desenrollar papel hasta la mano que asoma bajo la puerta · Tapar con corchos las tuberías de Pansin · Disimular sus pedos con campanadas · Meter la masa viva en el bol · Sujetar a los tres de la gabardina · Abrir el yelmo atascado como una caja fuerte · Rebobinar el pan quemado · Arrancar el bigote al enano de incógnito · Operar a la baguette que se tragó un móvil |
| **Delirio total** | Tenis de masa con el Dios del Pan · Salvar a la abuela del váter agujero negro · Pescar los ingredientes de la tarta sin gravedad |

### 6.5 Productos y recetas
Los pasos salen **solos y seguidos**: el jugador no los elige. No hay inventario: cada producto se prepara cuando un cliente lo pide.

| Producto | Pasos |
|---|---|
| **Pan en rebanadas** | Cortar |
| **Barra de pan** | Amasar → Hornear |
| **Magdalena** | Hornear → Decorar |
| **Tarta** | Amasar → Hornear → Decorar |
| **Torre de profiteroles** *(hito 1B)* | Equilibrar → Decorar |
| **Café** *(hito 1B)* | Servir |
| **Caja de rosquillas** *(hito 1B)* | Espolvorear → Empaquetar |
| **Brocheta de rosquillas** *(elegido, sin hacer)* | Ensartar. *Idea:* añadirle Espolvorear detrás |

| Microjuego | Instrucción | Mecánica | Ideas de variantes |
|---|---|---|---|
| **Amasar** | ¡AMASA! | Machacar el botón hasta dar forma a la masa | La masa de la tarta es enorme; otra se resiste y se encoge si paras |
| **Hornear** | ¡SÁCALO! | Tocar el horno cuando está en su punto | Tamaño y velocidad de tostado; humo que tapa la vista |
| **Cortar** | ¡CORTA! | Trazar cortes siguiendo las marcas | Número y dirección de los cortes; un pan que se mueve |
| **Decorar** | ¡DECORA! | Seguir un trazo con la manga pastelera | Magdalena, trazo corto; tarta, dibujo más largo |
| **Equilibrar** *(hito 1B)* | ¡EQUILIBRA! | Apilar sin que se caiga la torre | Altura de la torre; piezas de distinto tamaño |
| **Servir café** *(hito 1B)* | ¡SIRVE! | Mantener pulsado y soltar para que el café llegue a la línea; al soltar aún caen unas gotas | Chorro constante o cafetera con tos, a tirones |
| **Espolvorear** *(hito 1B)* | ¡ESPOLVOREA! | Agitar el azucarero hasta cubrir cada rosquilla, sin enterrarla | Rosquillas quietas o en una cinta |
| **Empaquetar** *(hito 1B)* | ¡EMPAQUETA! | Arrastrar las piezas hasta llenar la caja; siempre hay solución | Caja vacía o con una rosquilla pegada |
| **Ensartar** *(elegido, sin hacer)* | ¡ENSARTA! | Mover el palo arriba y abajo para enhebrar tres rosquillas voladoras por el agujero | Entre ellas vuela un flotador de pato: pincharlo pierde |

Los cuatro primeros productos y microjuegos son los de la fase 1. Al probarlos, el día se repetía: tres de los cuatro productos pasan por Hornear. Por eso **los productos nuevos evitan Hornear** siempre que se pueda.

**Recetario (más adelante):** colección que se puede consultar con los productos desbloqueados. Cada uno se añade al prepararlo por primera vez. No influye en la partida.

### 6.6 Fases
- **Fase 1:** bucle completo con los **4 primeros microjuegos y productos** de §6.5, para validar que es divertido.
- **Fase 2:** ampliar a **10 o más** microjuegos en paralelo con agentes, usando el contrato ya probado. Empieza en el hito 1B con Equilibrar, Servir café, Espolvorear, Empaquetar y los cuatro primeros imprevistos de §6.7, y sigue con la tercera tanda: Ensartar y otros nueve imprevistos.

### 6.7 Imprevistos
Microjuegos que **no son pasos de una receta**: a veces, uno irrumpe antes de un paso del pedido. Así, el mismo pedido no siempre se juega igual.

| Imprevisto | Instrucción | Mecánica |
|---|---|---|
| **Espantar palomas** | ¡ESPANTA! | Tocarlas antes de que piquen el pan |
| **Objetos perdidos** | ¡BUSCA! | Encontrar entre trastos lo que ha perdido un personaje, al azar cada vez: las gafas o la dentadura de la abuela, el rosario de la monja o la máscara del luchador |
| **Cobrar** | ¡COBRA! | Un cliente paga con un billete enorme: juntar el cambio exacto |
| **Aguantar la puerta** | ¡AGUANTA! | Machacar para cerrar la puerta del baño mientras Pansin empuja desde dentro, sin parar o a embestidas |

**Tercera tanda** *(elegidos por el autor el 2026-12-24)*. El **día** es el primero en que pueden salir **(ajustable)** y sigue la escalada de absurdo (§8.3):

| Imprevisto | Instrucción | Mecánica | Variante | Día |
|---|---|---|---|---|
| **Control de calidad** | ¡CLASIFICA! | Lanzar cada bollo a un lado: el bueno al cesto, el quemado a la basura | Uno parpadea: va al tercer cubo, que es un váter | 1 |
| **La mula** | ¡ALIMENTA! | Tirar atrás como un tirachinas y colar croissants en una boca que se abre y se cierra | Escupe los quemados | 3 |
| **Nube del baño** | ¡ABANICA! | Barrer la nube marrón hacia la ventana antes de que alcance los pasteles | La nube se divide | 3 |
| **Paraguas heroico** | ¡PROTEGE! | Girar el paraguas alrededor de la tarta, como un escudo, para parar los salpicones que le llegan en arco desde varios lados | Una ráfaga le da la vuelta | 5 |
| **Inspector de sanidad** | ¡ESCÓNDELAS! | Esconder cucarachas bajo el gorro solo cuando el inspector no mira | El inspector es un enano con bigote | 5 |
| **Payaso vengativo** | ¡ESQUIVA! | La cara sigue al puntero y esquiva tartazos | Uno es de vuelta | 5 |
| **Pansin cohete** | ¡PILÓTALO! | Pansin sale propulsado: mantener para acelerar hacia el puntero y meterlo por la puerta del baño | La puerta huye | 7 |
| **Trile de váteres** | ¿DÓNDE ESTÁ? | Seguir con la vista tres váteres que se cambian de sitio y tocar el de Pansin | Los váteres saltan | 7 |
| **Baguette a la fuga** | ¡SALTA! | Tocar para que la baguette con patas salte los charcos marrones; dos caídas y se pierde | A mitad se sube siempre a un monociclo | 7 |

**Cuarta y última tanda** *(elegidos por el autor el 2026-12-26)*. Con ella se cierran los microjuegos:

| Imprevisto | Instrucción | Mecánica | Variante | Día |
|---|---|---|---|---|
| **Papel, por favor** | ¡DESENROLLA! | Pansin pide papel a gritos: girar el rollo en círculos, sin ir tan deprisa que se rompa | Papel de una capa: se rompe con mirarlo | 2 |
| **Barba de moho** | ¡AFEITA! | Frotar para quitarle la barba de moho a un pan sin cortarle la boca | Tiene cosquillas y se mueve | 2 |
| **Glu, glu** | ¡DESATASCA! | Bombear arriba y abajo hasta que salga; si se para, se vuelve a hundir | Lo que atasca es un enano: se agarra y al final sale volando | 4 |
| **Fontanería fina** | ¡CONECTA! | Girar tuberías para que lo del váter llegue a la alcantarilla y no a la tarta | Una se afloja y se gira sola | 4 |
| **La colada de Pansin** | ¡ORDENA! | Arrastrar los calzoncillos tendidos para ordenarlos de más limpio a peor | Uno se mancha más mientras se ordenan | 4 |
| **Coro de culos** | ¡REPITE! | Cuatro culos cantan a pedos: repetir la melodía tocándolos en orden | Uno desafina y cambia de sitio | 6 |
| **Foto de familia** | ¡FOTO! | Disparar cuando los tres clientes sonríen y nadie se tira un pedo | Pansin se cuela por detrás sin pantalones | 6 |

- **Que se vean los nuevos:** en un día salen unos 4 o 5 imprevistos, así que los del último desbloqueo salen antes que los demás. Si no, los del día 7 apenas se verían.
- **Repetición:** el mismo imprevisto puede salir varias veces en un día.
- **Frecuencia:** más o menos uno cada tres pedidos, nunca en dos pedidos seguidos ni en el primero del día **(ajustable)**.
- **Si se acierta:** propina extra **(ajustable)**.
- **Si se falla:** el cliente pierde algo de paciencia **(ajustable)** y el pedido sigue. No se repite ni gasta reintentos.

---

## 7. Reputación, dinero y castigos

### 7.1 Reputación
- Barra visible. Si llega a **0**, el día acaba en el acto como fallido.
- **Sube** con clientes que se van contentos (+3) y con rachas sin fallos **(ajustable)**. El pedido especial no la cambia (§6.3).
- **Baja** con clientes que se van enfadados (−5) y con fallos (−2) **(ajustable)**. Antes un cliente perdido quitaba 8, y el día se hundía sin remedio.
- Se arrastra parcialmente entre días **(ajustable)**.

### 7.2 Dinero
- Cada producto tiene un precio base; los que llevan más pasos valen más **(ajustable)**.
- **Multiplicador por reputación:** con reputación alta se cobra más, y con baja, menos (por ejemplo, de ×0,5 a ×1,5, **ajustable**).
- **Propinas** por rapidez, por hacerlo perfecto o por el efecto de un cliente estrella.
- **Racha:** cumplido el objetivo del día, cada pedido perfecto seguido paga más: +2, +4, +6… hasta +10 monedas por pedido **(ajustable)**. Fallar un paso o perder al cliente del mostrador la devuelve a cero, sin quitar lo ganado. No la rompen fallar un imprevisto ni perder a alguien que aún espera en la cola, aunque eso sí baja la reputación. Es distinta de los pedidos perfectos seguidos que suben la reputación (§7.1), que cuentan todo el día y no se muestran.
- **Un único bote** *(cuando haya mejoras, §8.1; mientras, todo lo ganado va al rescate)*: el dinero de las mejoras sale del mismo bote que el del rescate. Gestionarlo es tarea del jugador: invertir en mejoras le ayuda a ganar más en los días siguientes, pero cada moneda gastada deja de contar para el rescate.
- Al final del día 7 se suma lo que quede en el bote y eso decide el final (§2.1).

### 7.3 Castigos justos
Un castigo debe sentirse **merecido**. La pérdida de reputación se modula según:
- **El momento de la jornada:** se castiga menos al principio, mientras el jugador entra en calor.
- **El cliente:** todos los normales pesan igual; los clientes estrella pueden pesar más o menos.
- **El evento:** durante un apagón o un sabotaje absurdo, los fallos castigan menos.

---

## 8. Progresión

### 8.1 Mejoras (estilo roguelite)
**Aplazadas:** quedan para una segunda versión o para el modo infinito. Si entran en la historia, habrá que volver a equilibrar el rescate, porque se pagan del mismo bote.

- Al final de cada día se ofrecen **3 mejoras al azar** y se paga una con dinero.
- Son mejoras **útiles**, no cosméticas. **Ideas:**
  - Horno rápido.
  - Café para la cola (más paciencia).
  - Delantal de la suerte (un reintento extra).
  - Campanilla (avisa del cliente que está a punto de irse).
  - Rollo de papel extra (Pansin pasa menos tiempo en el baño).

### 8.2 Desbloqueos
A lo largo de los 7 días se desbloquean **microjuegos**, **clientes**, **recetas** y **mecánicas**.

### 8.3 Curva de la semana (propuesta)

| Día | Novedades |
|---|---|
| 1 | Cola estricta (por orden de llegada), productos de 1 y 2 pasos y pocos clientes. La historia del principio enseña antes el marcador y la paciencia, con una práctica de dos clientes. |
| 2 | Nuevos clientes. Primer evento positivo. |
| 3 | **Cola elegible:** se puede hacer pasar antes a un cliente de la cola. La primera vez que hay alguien esperando, el tiempo se para y Pansin lo explica; sigue al colar a uno. Hora punta. |
| 4 | **Tareas en segundo plano** (el horno, que se quema si te olvidas). Primer sabotaje absurdo. |
| 5 | **Pedidos compuestos** (dos productos). Primer cliente "estrella" ligado a la historia. |
| 6 | **Colas más largas y clientes que se cuelan solos.** Aparición importante de un cliente estrella. |
| 7 | Día final: todo mezclado, velocidad alta y el pedido especial más grande. Se paga el rescate. |

**Escalada de absurdo:** la tienda se vuelve más absurda cada día. Los microjuegos, los clientes y los productos se desbloquean en este orden **(ajustable)**, y los anteriores siguen saliendo:

| Días | Tono |
|---|---|
| 1 y 2 | Una panadería normal, con un punto raro |
| 3 y 4 | Raro: pasan cosas que nadie comenta |
| 5 y 6 | Muy absurdo: lo raro ya es lo habitual |
| 7 | Delirio total |

### 8.4 Dificultad
Sube por **velocidad** (música y microjuegos), **pedidos más complejos** (variantes difíciles y compuestos) y **eventos**.

**La curva que se busca:** que cueste cada vez más y que el agobio de verdad llegue a partir de la mitad de la semana, el día 4.

**El ritmo sigue al jugador** *(en pruebas)*. Todo **(ajustable)**:
- Desde el tercer pedido perfecto, cada uno acelera los microjuegos, hasta el tope del día: ×1,1 el día 1, ×1,35 el día 4 y ×1,5 el día 7.
- Fallar un paso, o que se vaya por impaciencia el cliente del mostrador, quita la mitad de lo acumulado.
- Con el ritmo alto, los huecos de la cola se llenan antes.
- Fallar un imprevisto no lo frena, igual que no rompe la racha (§7.2).
- Desde el día 4 sale además una parte mayor de microjuegos de nivel 2: del 40 % al 70 %.

La velocidad fija para todos se descartó: en la simulación hundía a quien está aprendiendo, y quien domina el juego apenas lo notaba.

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
| **Pedo sísmico** *(hecho)* | Suenan las tripas de Pansin y un temblor sacude la tienda y el microjuego. |
| **Sin papel** *(hecho)* | Pansin pide papel: hay que lanzarle tres rollos entre pedidos o baja la reputación. |
| **Los tres enanos** *(hecho)* | Vienen disfrazados de señor alto. Con un pedido perfecto sueltan una pista que rebaja el rescate un 10 %; si no, roban 40 monedas del bote **(ajustable)**. |

Durante un sabotaje, los fallos castigan menos (§7.3).

**Por días** *(pedido por el autor el 2026-12-26)*: una vez que un suceso aparece, sigue saliendo los días siguientes y se repite dentro del día. Veces por día, **ajustables**:

| Día | Temblor | Sin papel | Apagón | Enanos | Hora punta |
|---|---|---|---|---|---|
| 1 | — | — | — | — | — |
| 2 | 3 | — | — | — | — |
| 3 | 2 | 2 | — | — | — |
| 4 | 2 | 1 | 3 | — | — |
| 5 | 3 | 2 | 2 | — | — |
| 6 | 2 | 2 | 2 | 2 | — |
| 7 | 3 | 2 | 3 | 1 | Sí |

#### 9.1.2 Eventos positivos
| Evento | Efecto |
|---|---|
| **Pansin inspirado** | Pansin sale del baño como nuevo y ayuda: durante 30 s todos los microjuegos son más fáciles. |
| **Pedo milagroso** | Pansin suelta un gas tan épico que la cola sale volando… y vuelve con la paciencia al máximo. |
| **Dios del Pan** | Desciende entre nubes de harina y regala cámara lenta: 15 s de microjuegos a media velocidad. |

### 9.2 Dolencias de Pansin (eventos de historia)
Pansin irá sumando dolencias. Cada una puede ser un evento o un modificador:
- **Diarrea explosiva aguda:** Pansin corre al baño. Mientras está dentro no comenta y llegan... ruidos. Aguantar la puerta es uno de los imprevistos (§6.7).
- *(Lista abierta: el autor irá añadiendo más.)*

---

## 10. Pansin como personaje

| Papel | Cuándo |
|---|---|
| **Da los objetivos** | Al inicio de cada día. |
| **Comenta en directo** | Durante el servicio, de vez en cuando: aparece en persona o grita desde el baño (ver §10.1). |
| **Evalúa el día** | Al cierre: nota y dinero del rescate (y oferta de mejoras, cuando las haya). |
| **Protagoniza eventos** | Sus dolencias, sus visitas y sus pedidos propios. |

### 10.1 Pansin como termómetro del día
Pansin **no está siempre en pantalla**. Sus intervenciones dan vida a la tienda y dicen cómo va el día sin añadir interfaz.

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
- **Mezcla:** manda lo que hace el jugador. Las acciones de los microjuegos suenan por encima de los avisos, y las voces y la música se apartan mientras se juega.
- **Música:**
  - **Capas dinámicas:** la misma canción suma instrumentos según la presión.
  - **Temas por situación:** día normal, hora punta, eventos, pedido especial y Pansin en el baño.
  - Tempo al compás de la intensidad.
- **Sonido:** balbuceo propio para cada tipo de cliente y para Pansin, y efectos con variación de tono.
- **Textos:** siempre cortos. Nada de tutoriales que haya que leer: se aprende jugando, con una frase de Pansin y una mano que señala.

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
| Duración | Duración exacta del día: se ajusta probando, con el rescate fijo en 2600 monedas (§2.1). |
| Reputación | ¿Cuánta se arrastra de un día al siguiente? |
| Finales | Contenido concreto de cada final. ¿Rescate parcial cómico? |
| Clientes | Orden de desbloqueo a lo largo de la semana y paciencia de los que aún no la tienen. |
| Clientes estrella | Las frases de ganar y perder (§6.3). |
| Microjuegos | ¿Funcionan los 4 microjuegos y productos de la fase 1 o hay que cambiar alguno? Se decide tras jugar el hito 1. |
| Pansin | Resto de dolencias. |
| Aprendiz | ¿Se ve al jugador? ¿Tiene nombre o aspecto? |
