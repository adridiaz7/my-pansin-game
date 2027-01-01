# Modo infinito

> **Reinicio del 2026-12-30.** De la lluvia de ideas anterior solo se conserva el pedo de Pansin como vehículo entre dimensiones. Lo demás está archivado al final.
>
> Nada pasa al `GDD.md` ni se programa hasta que el autor lo diga. **Se busca:** que se sienta como un modo nuevo y que no canse.

## Elegido por el autor

**La partida**
- Es independiente de la historia y da por hecho el final bueno: Eloise ya está en la panadería.
- **La meta es volver a casa.** Allí, una cinemática corta y a elegir: terminar o seguir en **maratón**.
- Cada **dimensión es una ronda** y se cierra con el pedo.
- **Las tres decisiones de cada dimensión** (2027-01-01):
  - **Objetivo:** si te ves capaz, vences al jefe y te llevas algo bueno para el resto de la partida. En rondas altas es más arriesgado, pero si vas bien puedes permitírtelo y acabar más roto.
  - **Vía de escape:** si la ronda o la partida se tuerce, el pedo te saca en cuanto tengas ocasión.
  - **Cartas:** ayudan y adaptan la partida a tu estilo.
- **El final de la partida** (2027-01-01): al cumplir el objetivo en un número fijo de dimensiones se llega al jefazo final y, al vencerlo, a casa. El número se decide cuando haya más dimensiones.
- **El dinero se cuenta por unidad** (2027-01-01): si un pedido da 8, el contador sube 8. El ×10.000 es solo de la historia.
- **Estructura de una dimensión:** la misma en todas; ver «Estructura de todas las dimensiones», más abajo.
- **El orden de las dimensiones es aleatorio** para cada jugador, incluida la primera (2027-01-01).
- **El objetivo de cada ronda es su sello** (2027-01-01). Lo da el miniboss, y hace dos cosas: es una **llave**, porque hay que reunir varios para volver a casa, y da un **poder permanente** y único de esa dimensión. Sustituye a la carta fuerte como premio del jefe: esas cartas acabarían repitiéndose. El poder ya está en el juego; lo de la llave, no, y la compra de cartas sigue saliendo después.
- El jugador decide cuánto se queda. Si la dimensión le favorece, se va complicando hasta que el agobio empuja a cambiar.
- Prefiere que se elija entre dos dimensiones, claras de un vistazo.
- No hay mejoras antes de empezar la partida.

**La intro** (idea del autor, 2026-12-31; boceto aprobado en `bocetos/intro.html`, sin programar; ahora toca diseñarla bien)
- El panadero de la acera de enfrente, rival directo en ventas, se entera de que Eloise ha vuelto sana y salva y le lleva a Pansin unos dulces de aspecto demasiado nuclear para celebrarlo. Es una trampa para indisponerlo.
- Pansin se los come: rugido de tripas abismal, barriga enorme, verde nuclear y un pedo tan colosal que rasga el espacio-tiempo. El vórtice absorbe la panadería en una transición épica.
- Una segunda cinemática, más breve: llegan a la primera dimensión, muy extrañados. Pansin se pregunta qué hacer y cómo volver a casa.
- **El rival:** alguien cercano al grupo de amigos. Unos 30 años, aunque aparenta casi 40; más alto que Pansin, delgado, pálido y algo encorvado. Pelo negro con entradas hasta media cabeza, frente muy despejada, cara redonda, barba rala de varios días, ojos castaños, manos largas y finas, brazos algo peludos. Chaleco y pantalón de panadero del siglo pasado.
  - **Expresión, muy sutil:** entre risa malvada, sarcástica y perturbadora, como si acabara de contar un chiste muy negro y esperara tu reacción.
  - **Manía:** suelta puyas para tocar la moral, no para enfadar. Mete un insulto leve en cada frase.
- El vórtice se traga también al rival; solo cae algo suyo (en el boceto, un gorro; como ya no lleva, hay que decidir otra cosa).
- **Que sea larga es parte de la gracia.** Mucho dramatismo: el rival prepara los dulces, camina hacia Pansin, y este los mira con asombro y gula y se los come. La tensión crece hasta un primer plano de Pansin y una explosión enorme.
- Tiene que quedar claro que van a **otra dimensión**, no al espacio. Sin título final: suena la campana y un cliente dice «¿Está abierto?».
- **A pantalla completa,** sin franjas negras, y **todo con dibujos:** nada de monigotes por código. Montaje al día en `bocetos/intro-pelicula.html`; las frases se cambian al final.
- Con efecto de película, lejos de las viñetas del modo historia. Las mecánicas se descubren poco a poco; el onboarding, más adelante.

**El guía** (idea del autor, 2026-12-31; en el prototipo, con textos provisionales)
- **Se llama Ventosín** (autor, 2027-01-01). **Aspecto definitivo, aprobado, dibujado y montado en el juego el mismo día:** un genio de gas con bigote francés frondoso, sombrero vaquero y mala leche, musculado, con el torso en V que se estrecha hasta la cintura, como si saliera a presión de algún sitio. **No** debe parecer el genio clásico de la lámpara. Cuatro poses (en jarras, quejándose, señalando y dando el alto) y tres caras para su botón (dormita, despierto y a punto de reventar). Originales en `gemini_temporal/infinito_ventosin*.jpeg`; fichas en `tools/objetos/infinito_ventosin_*.mjs`.
- Un ente gaseoso, entre genio de la lámpara y fantasma, verde y marrón radiactivo, que hace de Virgilio de Pansin por las dimensiones.
- **Solo en la primera partida** al infinito. Después no habla, o solo como gag (por ejemplo, en una dimensión gaseosa).
- **Cómo aparece:** nada más aterrizar, Eloise le echa la bronca a Pansin y lo estruja (microjuego **¡Estruja!**: mantener pulsado y soltar en su punto, tres veces; no se puede perder). Del último apretón sale una nube sin cara, que flota muda hasta que un cliente pide el primer bocata de chorizo. Entonces le salen ojos y bigote, y habla.
- **Es el botón del pedo:** hasta que explica los bocatas no hay botón ni cuenta. Al terminar, se mete en la columna y se queda ahí. En las siguientes partidas ya está puesto. Falta su imagen definitiva, que se hará en Gemini.
- **La bronca y el abrazo** (2027-01-01, en el juego): a pantalla completa y con planos, como continuación de la intro. Al final suena la campanilla y asoma el hámster, que es el primer cliente.
- **Cambiado el 2027-01-01** (ya en el juego): no sale en ¡Estruja!; una nube pulula por el mostrador hasta que huele el primer bocata. Cada lección oscurece la pantalla y enfoca una sola cosa. Textos definitivos en `textos_ventosin.txt`.
- Explica cada cosa la primera vez que pasa: los bocatas, el primer harto, el primer desatascador, cómo se gasta (con el váter a medias) y el pedo listo. **Las cartas, pendientes** hasta que se definan.
- Más adelante habrá que contar por qué el bocadillo de chorizo tiene el poder de viajar entre dimensiones. Sin prisa.

**El aspecto de cada dimensión**
- **El mostrador va siempre tintado con el color característico de su dimensión** (regla del autor, 2026-12-31). En la de sin gravedad, azul noche suave. Los microjuegos no se tiñen: en algunos, el color es información.

**El recorrido de una dimensión**
1. **Carta gratis** al entrar.
2. **Clientes normales**, y entre ellos algunos que piden bocata de chorizo.
3. **Tres esbirros** del miniboss: clientes especiales, con aspecto y microjuego propios. Cada uno da un fragmento.
4. **Miniboss,** al reunir los tres fragmentos, con un minijuego único.
5. **Sello** tras vencerlo (2027-01-01; en el prototipo sigue siendo la carta comprada).
6. **Prórroga:** quedarse a ganar dinero.
7. **Pedo** a otra dimensión. Se puede usar antes, en cualquier fase, para huir.

**Las piezas**
- **Bocatas de chorizo:** un número fijo carga el pedo, que se guarda para cuando se quiera. Tendrán un **microjuego único**: como salen pocos, no se hará repetitivo. Desde el 2027-01-01 es **Pansin gancho**, ya en el juego (`src/microgames/gancho`).
  - Cuelga del techo y baja a por el bocata sin tocar nada. Cada bocata trae una regla nueva: baldas, láseres y palomas. Las versiones descartadas, en `docs/DECISIONES.md`.
  - **¡A tortas!** (boceto aprobado el 2026-12-31; en la reserva). Un recuerdo de Pansin: le quitó el bocata a otro a bofetadas con lonchas de chorizo. Son dos adultos.
  - Una diana enorme late en la mejilla buena y la otra se la tapa. Vale tocar en toda esa mitad. La diana solo cambia al acertar, y fallar no bloquea.
  - Tres peleas, una por bocata: el dueño (5 tortas), el dueño con un cazo en la cabeza (7) y su abuela (9), en 8 s. Al ganar, Pansin muerde el bocata: «Qué tiempos...».
  - Se descartó la primera versión, en la que había que buscar el lado sin tapar: con prisas no se entendía.
- **Jefes:** la mayoría serán los de la historia disfrazados según la dimensión, con otros minijuegos. También habrá jefes nuevos, que se irán definiendo.
- **Miniboss:** entra de cuerpo entero y después se asoma, gigante, ocupando toda la cola y metiéndose en el espacio del microjuego. Desde la primera prueba, ataca y recibe daño (antes, «sin afectarlo»); más adelante, seguramente, tendrá un juego propio. Hay que pulirlo muy bien cuando toque.
- **Los desatascadores, en lugar de los fragmentos** (autor, 2027-01-01, ya en el juego; en el código siguen llamándose `fragments`): el desatascador es una **reliquia rarísima en todas las dimensiones**, al estilo de las gemas del infinito, y por eso lo atesoran. Cada esbirro lleva uno **entero**; al derrotarlo lo suelta y te lo quedas. Cuando el jefe ha perdido tres, se harta y viene a por ti. Sustituye a lo de montar uno con tres piezas del punto siguiente.
  - **Aspecto** (autor, 2027-01-01): de cristal o piedra preciosa, lujoso y místico, con cierto poder cósmico. Dibujado, entero y hecho añicos, junto con el bocata de chorizo: `gemini_temporal/infinito_reliquia.jpeg`.
  - **Cuándo llega el jefe** (autor, 2027-01-01): solo con los tres a la vez. Se pueden gastar incluso teniendo tres, si el jefe aún no ha llegado; entonces hay que volver a reunirlos. Da igual haber gastado alguno antes. Ya está en las reglas del juego.
  - **El váter, pintado y con carácter** (autor, 2027-01-01, ya en el juego): chulo, agobiado y en pánico, según lo lleno que esté, con un ventanal en la taza. Original, con el zurullo, en `gemini_temporal/infinito_vater.jpeg`.
  - **En la cola** (autor, 2027-01-01): **verde, el bocata; azul, el desatascador**. El del bocata va en una nube de gas; el del esbirro, en un estallido de cómic. La gema tallada se probó y no convenció; las demás formas, en `bocetos/globos.html`.
- **La columna, con dos botones** (autor, 2027-01-01, ya en el juego): arriba, Ventosín con los bocatas debajo; abajo, el váter con los desatascadores encima, y se toca el propio váter para desatascarlo. Los dos cuentan igual, con dibujo y número («1/3»). Sin marcos, para no competir con los microjuegos. El **hueco del centro** queda libre para Eloise, si acaba siendo una mecánica, o para otra cosa. Los huecos tallados se descartaron por ocupar demasiado. *Propuesto por Claude:* «¡DESATASCA!» solo sale con el váter a tres o más. Ventosín cargado no lleva rótulo, porque dificultaba la lectura (autor). Boceto para tocar: `bocetos/mostrador.html`.
- **Fragmentos (versión anterior):** son las piezas de un arma cósmica legendaria, el **Desatascador Galáctico Supremo** (autor, 2026-12-31): por eso romper una desatasca el váter. Doble uso. Se puede **romper** uno en una emergencia, y suelta a lo grande el poder de su dimensión (sin gravedad: la cola cae de culo al suelo y recupera la paciencia), pero falta para el jefe. Al vencerlo, los tres se funden en el **sello**, que da un poder permanente de esa dimensión para el resto de la partida. Lo de romperlos ya está en el prototipo; el sello, no.
- **Cómo se pierde:** aquí no hay reputación ni se cobra según ella. Cada cliente que se harta se convierte en un zurullo y cae al **váter** de la columna derecha; con el quinto se desborda y se acaba la partida. Fallar un microjuego cuesta tiempo y un 15 % de la paciencia del atendido; al tercer fallo del mismo pedido, se harta. Perder contra el miniboss mete uno. Romper un fragmento lo vacía entero (**por afinar jugando**: quizá solo dos o tres), y huir con el pedo deja siempre uno dentro.
- **Cartas:** huecos limitados, y se pueden cambiar. Se están diseñando desde cero: ver «Las cartas y sus tres caminos».
- **Eloise:** elemento activable, si entra finalmente.

**Las cartas y sus tres caminos** (autor, 2026-12-31)
- Son **pasivas**: actúan solas cuando pasa algo. Con tanto ritmo no caben más botones.
- Tres caminos, cada uno un estilo de juego, con cosas que ya se conocen del modo historia:
  - **Calma:** tener a la cola tranquila.
  - **Dinero:** forrarse.
  - **Chapuza:** fallar y salir ganando.
- **El camino no obliga:** se puede cambiar en cualquier momento y mezclar cartas de varios.
- **Ninguna carta muerta:** todas tienen un mínimo de sinergia entre sí. Los niveles de sinergia se fijan cuando haya cartas.
- Se diseñan pensando en una **partida avanzada**, con el agobio alto: alivian sin diluir la dificultad. Al principio manda la habilidad.
- Sirven para todas las dimensiones, así que tienen que funcionar con **la regla única de cada una**.
- **Pocos conceptos:** el gas y los fragmentos quedan fuera de las cartas.
- *Propuesto por Claude, sin confirmar:* cada carta se explica en una frase, se ve actuar en la tienda y salva a uno, nunca a toda la cola.
- **Tono:** humor absurdo con un toque leve escatológico.
- **Todo sale de nuestro lado del mostrador.** El cliente solo reacciona (cambia de cara, salta, tiembla, sube, baja o lleva algo pegado): así un dibujo vale para los 20 tipos.
- **Quien actúa es un ente** que mora entre dimensiones. Es solo un recurso gráfico: no entra en la historia ni se explica, y **nunca se verá su diseño completo**. Cada carta enseña un trozo o un objeto distinto. Tiene que diferenciarse de Pansin y del gas guía. Nombre sin importancia (provisional, «el Inquilino»).
  - *Aspecto propuesto por Claude:* sólido y mudo, piel rosa chicle con verrugas y contorno grueso; asoma por una grieta pequeña en el mostrador.
- **Se va carta por carta,** empezando por Calma.
  1. **Mano sospechosa** (Calma, sencilla): cada vez que sirves a alguien, una mano le da una palmadita al más desesperado de la cola y lo calma. Le deja una mancha. Texto provisional: «No preguntes dónde ha estado esa mano».
  2. **Salpicadura** (Calma, fuerte; idea del autor): cuando un cliente cae al váter, salpica a toda la cola, que se queda paralizada 5 segundos. Es la excepción a «salva a uno»: ya se ha pagado con un cliente.
  3. **Pa'dentro** (Calma, sencilla): cuando alguien se pone rojo (menos del 30 % de paciencia), el ente se lo traga y a los 5 segundos lo escupe babeado, con la misma paciencia. Uno a la vez, y una sola vez por cliente. Sustituye a Lengüetazo, descartado por parecerse a Mano sospechosa.
  - **Dinero:**
    - **Fiebre del oro** (sencilla): si sirves a alguien que está rojo, una cola peluda le hace cosquillas y estornuda el doble de monedas.
    - **Ojete al plato** (sencilla): cada cliente nuevo deja propina nada más llegar, porque un ojo enorme lo mira fijamente.
    - **Sin factura** (fuerte): al juntar unas 120 monedas (unos 10 pedidos), se las cobra y saca un zurullo del váter. Es el mismo dinero con el que se compra la carta del miniboss.
  - **Chapuza** (actúan al fallar un microjuego):
    - **¡Quieto ahí!** (sencilla): el primer fallo de cada pedido no cuenta. Un pie le encasqueta un calcetín al cliente, que no ha visto nada.
    - **Manda narices** (sencilla): cada fallo lo compra por unas monedas una nariz con monóculo.
    - **Para llevar** (fuerte): el primer fallo de cada pedido sale de un culazo hacia el más desesperado de la cola, que se lo come, paga la mitad y se va.
  - **Por vigilar, con el simulador:**
    - Mano + Pa'dentro sale demasiado fuerte en los bocetos.
    - Ojete al plato puede dar demasiado dinero. Idea del autor: una pausa entre propina y propina (el ojo se duerme).
    - ¡Quieto ahí! + Para llevar: podría convenir fallar siempre una vez por pedido. Y Manda narices, con microjuegos que se fallan en un segundo.
  - **Simulador y agente de equilibrio** (acordado, 2026-12-31): se crean cuando las nueve cartas estén en el prototipo.
  - **En la reserva:** *Moneda con hilo*, cada cliente nuevo se entretiene 3 segundos persiguiendo una moneda. El autor vio que es más de Calma que de Dinero.
  - Bocetos jugables: `bocetos/cartas-calma.html`, `bocetos/cartas-mano-buche.html`, `bocetos/cartas-dinero.html`, `bocetos/cartas-ojo.html` y `bocetos/cartas-chapuza.html`.
- **Las nueve están en el prototipo** desde el 2026-12-31. Siguiente paso: que el autor juegue una partida; después, el simulador y su agente.
- **Las dimensiones definitivas serán referencias al grupo de amigos.** Las de ahora, como el mundo al revés, son pruebas de concepto: no hay que ajustar las cartas a ellas.
- **La fusión de los tres alliolis:** nombre del autor para una carta especial, referencia al grupo de amigos. Sin concepto todavía. *Idea de Claude:* que una los tres caminos.

**El jefazo final del modo** (*idea del autor, 2026-12-31; se desarrolla al final*)
- El **rival**, el panadero de la acera de enfrente, que ha absorbido la energía de infinitas dimensiones y se ha convertido en una **amalgama monstruosa omnipotente**. Le vino al ver los trozos rosas del ente de las cartas.
- Encaja con la intro: el vórtice también se lo traga a él.
- *Por decidir:* si los trozos rosas de las cartas eran suyos. Hoy el ente no entra en la historia y nunca se ve entero; esto lo cambiaría, y sería justo la sorpresa.

**La interfaz**
- El pedo, y Eloise si entra, se ven siempre, también durante los microjuegos.
- Todo en la columna derecha, por parejas y sin rótulos: los bocatas sobre el pedo que cargan, y los fragmentos sobre el váter. Cada uno, con una sola imagen y su cuenta debajo. La imagen del botón del pedo se cambiará al final por otra más descriptiva.
- La estética de los botones se define al final.

**Más adelante**
- El reto entre amigos, las cartas que actúen sobre los jefes y el arte con referencias nuevas al grupo de amigos.

## Estructura de todas las dimensiones

Todas siguen la misma, con la espacial como base (autor, 2027-01-01). Alguna podrá ser especial; se verá caso a caso. Cómo se crea una, paso a paso: skill `/nueva-dimension`.

**Lo que no cambia nunca**

El recorrido es el mismo en todas:

1. **Entrada:** una carta gratis. En la primera partida del jugador, la carta llega después del tutorial, sea cual sea la dimensión.
2. **Servicio:** los clientes de siempre, con sus microjuegos de siempre. Uno de cada seis pide un bocata de chorizo.
3. **Tres esbirros,** uno cada siete clientes, cada uno más difícil. Cada uno suelta un desatascador cósmico.
4. **Acecho:** con los tres, el jefe tarda entre dos y cuatro clientes, y se le nota venir.
5. **Jefe:** entrada, juego propio y derrota.
6. **Premio:** su medalla, con un poder para toda la partida, y la tienda de cartas.
7. **Prórroga:** quedarse a ganar dinero, hasta que se suelta el pedo.

También son comunes: Ventosín y su botón, el váter y los desatascadores, las cartas, el color de la cara como medida de la paciencia y los microjuegos sin teñir.

**Lo que se rellena en cada una**

| Pieza | En la espacial | Qué hay que decidir |
|---|---|---|
| **Tema y parodia** | Star Wars, con una guerra de panaderías | De qué se ríe. Dibujos propios, sin copiar |
| **Cielo** | Nebulosa, planeta hogaza y naves de pan | Un fondo y tres cosas que lo crucen |
| **Mostrador** | Azul noche, con canto de chapa | Su color característico y su canto |
| **Lo que pulula por el mostrador** | Guardia, taza, hogaza y cazas flotando | De tres a cinco objetos y cómo se mueven |
| **Lo que llevan los clientes** | Pecera de astronauta | Un solo accesorio para todos, que **deje ver el color de la cara**, y quién no lo lleva |
| **Esbirros** | Soldados con escurridor y rodillo | Un tipo de esbirro y **un microjuego propio** con tres niveles |
| **Acecho** | Vaho, brasa del porro y su sombra rondando la cola | Tres avisos que sean la misma cosa: uno del momento, uno que se queda y él, sin enseñarlo |
| **Entrada del jefe** | Apagón, pasos lentos y sale de la sombra ya en el duelo | Cómo irrumpe, y que **empalme sin corte** con su juego. Una sola presentación, con su nombre en el cartel dorado |
| **Juego del jefe** | Duelo a barrazos | Único, que no se repita con otro jefe. Tres momentos |
| **Derrota** | Se hace ceniza de cigarro y queda la olla | Un final propio, del que sale la medalla |
| **Medalla y poder** | La Fuerza: cada cinco pedidos, uno se hace solo | Un poder pasivo que **le robas al jefe** y se ve actuar |
| **Música** | La de la tienda y «Final Count» en el duelo | El tema del jefe y, si se quiere, el de la dimensión |

## Primera dimensión: sin gravedad (prototipo del 2026-12-30)

Prueba de concepto jugable, con monigotes por código. Está en la rama `prototipo/infinito-sin-gravedad` y no toca la historia ni la partida guardada. **Todo es provisional**, números incluidos (`INFINITE`, en `src/config.ts`).

**Cómo se abre** (`npm run dev`): `?infinito=1` es la primera partida, con el guía; `?infinito=directo` se lo salta; `?infinito=jefe` ante el miniboss, `?infinito=pedo` con el pedo cargado y `?infinito=vater` con cuatro en el váter y dos fragmentos. Para probar cartas en una partida avanzada se añade `&cartas=mano,buche`, `&dimension=4` o `&dinero=300`. Los nombres: `mano`, `buche`, `salpicadura`, `estornudo`, `ojo`, `fontanero`, `calcetin`, `arte` y `llevar`.

- **Dirección elegida (2026-12-31), sin programar; es lo siguiente, antes que el poder de su sello (2027-01-01):** parodia de Star Wars, con naves, cazas, planetas y soldados volando por ahí. Los dibujos finales serán propios, distintos de los originales. El jefe será el pirata de la historia, caracterizado de villano espacial (Darth Vader o el emperador) y con un porro láser rojo, en lugar del Comandante Migas. Los minijuegos propios se diseñarán más adelante, con más dimensiones y referencias.
- **Su sello es la Fuerza** (autor, 2027-01-01; en el juego ese mismo día, para probarla: `?infinito=fuerza`): se activa sola, sin botón, cada cinco pedidos servidos con éxito. Dura toda la partida, también en las demás dimensiones.
  - *Propuesto por Claude, sin confirmar:* al activarse, el pedido siguiente se hace solo entero. Un cliente harto no suma, pero tampoco pone la cuenta a cero. Así está en el juego.
  - *Propuesto por Claude, en el juego:* la medalla va en el hueco de la columna, con cinco luces que avisan de cuándo toca. No vale contra esbirros ni jefes, ni con los bocatas de chorizo.
  - *Propuesto, sin confirmar, para todos los sellos:* le robas el poder al jefe y lo usas en tus microjuegos.
- **El jefe** (autor, 2027-01-01): el pirata de la historia, vestido al estilo de Darth Vader, con una olla por casco y la cara a la vista.
- **Cada jefe tiene un juego único** (autor, 2027-01-01), que no se repite con otro. El de este es el **Duelo a barrazos**: el porro láser contra una barra de pan. Le gustó la idea; boceto jugable en `bocetos/duelo.html`. Probado: le gusta.
  - Ficha del jefe, con su aspecto y sus prompts: `docs/JEFES_INFINITO.md`.
  - Una sola regla: poner la barra donde brilla la línea. El corte nunca apunta a donde ya está la barra.
  - Fallar corta una rebanada (cinco y se acaba); parar consume el porro.
  - Tres momentos: cortes de uno en uno; te quita la barra con la Fuerza y hay que tocarla para recuperarla, con cortes de dos en dos; y choque, machacando. Unos 25 segundos.
- **Los esbirros** (autor, 2027-01-01): soldados con escurridor por casco y un rodillo que dispara, la *Tropa Tostada* (nombre provisional, de Claude). Su microjuego será **¡Ni una!**, en lugar de ¡Cázalos!: disparan sin parar y no aciertan nunca; solo unos pocos tiros vienen hacia ti, y se tocan para devolvérselos. Boceto jugable en `bocetos/tropa.html`.
  - **Su papel** (autor, 2027-01-01): los esbirros intentan impedirte avanzar en la dimensión; cuando caen los tres, tiene que venir el jefe a pararte.
  - **El jefe se anuncia en sombra** (autor, 2027-01-01): se intuye la forma, pero no se ve nada del diseño.
  - **Retoques tras su primera prueba, en el boceto:** se golpea con una sartén, el primer tiro se congela hasta que lo devuelves y la trinchera lleva un cartel de «No pasarás». Al autor le convence.
  - **En el juego desde el 2027-01-01** (`src/microgames/devolver/`, con su README), en lugar del marciano y de ¡Cázalos! La trinchera es de **sacos de harina** (autor). La lección solo sale con el primer esbirro de la primera dimensión. `?microgame=devolver&difficulty=1`, 2 o 3.
  - Son un recluta, una pareja y un sargento con dos soldados. Al vencer a cada uno se apaga la luz, se oye respirar al jefe y se ve su silueta, **grande en los tres** (autor).
- **Boceto del 2027-01-01:** `bocetos/fuerza.html`, visto por el autor: le gusta el concepto. El villano levanta con la Fuerza a quien pierde la paciencia, lo estruja y cae al váter; asoma más con cada fragmento. Compara dos trajes: capucha y casco de olla.
  - *Por decidir:* quién hace flotar a los clientes en la prórroga, cuando el villano ya está vencido.
- **Ambiente, gustó en boceto:** mostrador en azul noche suave y objetos con sombra flotando por el mostrador, ya en el prototipo; los clientes con pecera de astronauta, en el juego desde el 2027-01-01 en lugar del flotador. No se tiñen los microjuegos: en algunos, el color es información.
- **Lugar** (2027-01-01, en el prototipo): una guerra de panaderías. Detrás de la cola, nebulosa, un planeta hogaza y naves de pan; sobre el mostrador, con su sombra, flotan un guardia, una taza, una hogaza y dos cazas, que desaparecen mientras se juega. El mostrador, el de siempre en azul noche, con un canto de chapa remachada.
- **Paciencia:** se ve en el color de la cara, como en la historia. Que flotaran más alto cuanto menos les quedaba se descartó. Colar a alguien tampoco le devuelve paciencia.
- **Bocatas:** 3 cargan el pedo. Lo pide uno de cada 6 clientes normales (antes 3: el pedo se cargaba mucho antes que el jefe) y se ve en la cola. Se consigue con Pansin gancho, y la dificultad la pone el bocata que toca.
- **Esbirros:** la tropa de arriba, cada 7 clientes servidos (antes 2 y 4: los fragmentos llegaban enseguida). Si se va sin servir, vuelve.
- **Jefe, el pirata oscuro** (2027-01-01, en el prototipo): la cola huye, se va la luz y su sombra se acerca hasta el duelo. Su juego es el **Duelo a barrazos**, a pantalla completa. Si se pierde, cae uno al váter y se puede repetir. Ficha en `docs/JEFES_INFINITO.md`.
- **Cartas:** 4 huecos y las nueve nuevas (`core/infinite/cardRules.ts`). Sus números, en `INFINITE.cards`; su aspecto, en `ui/infinite/cards/cardArt.ts` y `cardsView.ts`; lo que hacen en la cola, dibujado por código (`ui/infinite/cards/`). Para llevar no elige ni a esbirros ni a quien pide bocata, y Pa'dentro no se traga al que se está atendiendo.
- **Presión:** cada 30 s bajan la paciencia y la espera entre clientes, y suben los microjuegos.
- **Prórroga:** se cobra un 50 % más.
- **Pedo:** mantener pulsado medio segundo, también en mitad de un microjuego. Al otro lado, el váter empieza con uno.
- **Final:** el váter se desborda, «¡A la mierda!», resumen y vuelta a empezar.

**Aún no está:** otras dimensiones (el pedo lleva a esta misma, más difícil), elegir entre dos, volver a casa, Eloise, el guardado y los récords.

**Medido con el bot, que no falla nunca (2027-01-01):** el pedo se carga a los 2 min 17 s y el miniboss llega a los 3 minutos, con 396 monedas.

**Segunda partida del autor (2027-01-01):** cargar el pedo no le hizo dudar, nada avisaba de que venía un jefe y faltaba un motivo para quedarse. La primera dimensión, demasiado fácil. Antes, en la primera partida, se le hizo corta y no notaba el efecto de las cartas: pendiente de mejorar.

## Propuesto por Claude, sin confirmar

- **Sellos (2027-01-01):** tres para volver a casa, con más dimensiones que sellos necesarios, para que huir no sea siempre un error. No ocupan hueco de carta.
- **Que se vea venir al jefe:** el hueco del sello, vacío en la columna desde el principio, y la sombra del miniboss, que crece al fondo de la tienda con cada fragmento.
- **Duración y dificultad:** dependen del puesto en la partida, no de la dimensión, porque el orden es aleatorio. La que toque primero, fácil y corta; las siguientes, más largas y duras. Cualquiera tiene que servir de estreno, con el guía incluido.
- 3 bocatas para cargar el pedo, con uno garantizado cada pocos clientes. En la cola se marca quién lo pide, porque hoy solo se ve el pedido del atendido.
- El pedo corta en seco el microjuego, y hay que mantenerlo pulsado medio segundo.
- Al volver a una dimensión se conservan los fragmentos.
- Un solo microjuego de esbirro por dimensión, con tres niveles; el del miniboss es su versión final. Los esbirros llegan cada pocos clientes servidos.
- Los microjuegos normales no se adaptan a cada dimensión.
- Al llegar el miniboss, la cola huye y vuelve después.
- 4 huecos de cartas. La gratis, sencilla y solo la primera vez que se pisa la dimensión; la comprada, potente, y la vende el miniboss derrotado.
- Las cartas se consultan en la pausa, y su dibujo salta un instante cuando actúan.
- Unos 15 minutos hasta casa, guardado en cada salto y una dificultad de fondo que sube siempre un poco.
- El récord cuenta dimensiones superadas, con el dinero ganado para desempatar.

## Por decidir

- **La entrada del jefe** (autor, 2027-01-01, en el juego y pendiente de que la pruebe): con los tres desatascadores tarda unos clientes, con avisos; después, apagón, su sombra se acerca y sale de ella ya en el duelo. Detalle en `docs/DECISIONES.md`. Para probarla: `?infinito=acecho`.
- Cuántos sellos hacen falta y qué pasa al repetir una dimensión que ya lo ha dado.
- Dónde se compran ahora las cartas fuertes.
- Qué hace Eloise y cómo se carga.
- Cuáles son las primeras dimensiones y si se empieza por una completa o por dos.
- Qué cartas hay.
- Qué pasa al fallar con un esbirro o con el miniboss.

## Comprobado

- Cabe un lateral fijo a la derecha si todos los microjuegos usan 816 px de ancho en vez de 928. Mirado en Amasar, Hornear y Empaquetar; faltan los demás.
- El juego ya sabe traer clientes invitados (los enanos), dibujar jefes enormes y vaciar la tienda sin penalizar.

---

# Archivo: lluvia de ideas del 27 y 28 de diciembre de 2026

> **Descartado como plan.** Se guarda solo como consulta.

> **Aquí no hay nada decidido.** Es un cuaderno para pensar. Lo que se apruebe pasará al `GDD.md`, que es el que manda.
>
> Las respuestas son pistas, no decisiones: este modo tiene que estar muy curado.
>
> **De menos a más (2026-12-28):** se desarrollan pocas cosas a la vez, con mimo, y se van metiendo poco a poco. No va a entrar todo de una.
>
> **Se busca:** diversión, variedad, ritmo y rejugabilidad.
> **Punto de partida del autor (2026-12-27):** enfoque *roguelite*, para que cada partida se sienta diferente. Sin prisa.

**Cómo usarlo:** contesta en `>` lo que te apetezca y en el orden que quieras. Vale «ni idea», «me da igual» o una idea que no esté en la lista. Los ejemplos son para arrancar, no son un menú cerrado. Las marcadas con ⭐ condicionan a muchas otras.

---

## 0. De qué partimos

- **Hay mucho hecho:** 29 microjuegos, los clientes y sus voces, siete jefes con juego propio, sabotajes, eventos positivos y música.
- **Ideas aparcadas que encajan:** las mejoras (GDD §8.1), el reto diario (§3), los pedidos compuestos y las tareas en segundo plano (§8.3).
- **La velocidad tiene un tope de ×1,6:** por encima hay microjuegos que no dan tiempo. La dificultad no puede ser solo «más rápido».
- **Los clientes normales solo cambian de aspecto, voz y paciencia** (§5.4). Darles reglas en el infinito sería una novedad, pero contradice lo que dice hoy el GDD.
- **Jefes, idea que gustó el 2026-12-27:**
  - *Última oportunidad:* con la reputación a 0, un jefe viene a cerrar la tienda, y cada trozo de su juego devuelve reputación.
  - *Visitas:* un jefe se pone en la cola y su manía invade los microjuegos hasta que se le atiende.
  - Se pensó antes del enfoque roguelite, así que se puede revisar entera.

---

## 1. La sensación

**1.1 ⭐ Termina una partida. ¿Qué quieres que le cuente el jugador a un amigo?** «He llegado al turno 14», «me ha salido una combinación rotísima», «no te vas a creer lo que me ha pasado»...
> Tres cosas: la anécdota («no te vas a creer qué ha pasado»), la combinación rotísima y la marca («he llegado al turno 14»). No marcó «casi me salvo en el último segundo».

**1.2 ⭐ ¿Cuánto debería durar una partida normal? ¿Y una muy buena?** 5 minutos para el autobús, 15 o 20 para una combinación que crece, 40 para una épica...
> De 10 a 15 minutos, pero según la habilidad puede durar más: así, parte del progreso recae en lo bien que juega el jugador.

**1.3 ¿Qué roguelites o juegos de «una más» te han enganchado, y qué tenían?** También sirve al revés: ¿cuál te aburrió, y por qué?
>

**1.4 De la historia, ¿qué momento te divierte más y querrías que pasara más a menudo? ¿Y cuál te saltarías?**
>

**1.5 ¿Qué pesa más: la habilidad de las manos o las decisiones entre medias?** ¿Un jugador torpe pero listo debería llegar lejos?
> En principio, 65 % manos y 35 % decisiones; se irá viendo. «La clave es pasárselo bien, pero dudo que quieran jugar muchas partidas.»
>
> *Nota de Claude, por confirmar:* si se juegan pocas partidas, la primera ya tiene que ser muy divertida. Lo loco debería salir pronto, y los desbloqueos largos pesan menos.

---

## 2. La estructura de una partida

**2.1 ⭐ ¿Qué forma tiene?**
- Una sola jornada continua, con pausas muy cortas para elegir.
- Turnos cortos, de 60 a 90 s, con una elección entre cada uno.
- Un mapa con caminos: hora punta, tienda, jefe o descanso, y tú eliges la ruta.
- Otra cosa.
> Turnos cortos, de 60 a 90 s, con una elección de pocos segundos entre uno y otro.

**2.2 ¿Es infinito de verdad, o tiene un final que se puede alcanzar y después se sigue por récord?**
> Se puede llegar a casa, con un final propio, y después volver a perderse para seguir por el récord.

**2.3 ¿Cómo se pierde?** Reputación a 0, como en la historia; un número de vidas; una cuota de dinero que sube en cada turno, como un alquiler; que Pansin no llegue al baño...
>

**2.4 ¿Hay momentos para respirar?** ¿Qué pasa en ellos: tienda, charla con Pansin, un microjuego tranquilo, nada?
>

**2.5 ¿Se empieza siempre igual?** ¿O se elige algo al abrir: un aprendiz, una panadería, un delantal, una dolencia de Pansin?
>

**2.6 ¿Se puede dejar a medias y seguir otro día?**
>

---

## 3. Las mejoras

**3.1 ⭐ ¿Cómo de locas?**
- Discretas: +10 % de paciencia.
- Con personalidad: «los hornos nunca queman, pero explotan».
- Que rompen el juego: «cada pedo de Pansin sirve a un cliente».
> Una mezcla que va a más: al principio, mejoras con personalidad; según se avanza, las que rompen el juego.

**3.2 ⭐ ¿Quieres combinaciones, mejoras que juntas hacen algo que ninguna hace sola?** Por ejemplo, una en la que cada temblor llena la barra de gas y otra en la que el gas acelera los hornos.
> Sí: «me salió una combinación rotísima» es una de las tres cosas que quiere que se cuenten (1.1).

**3.3 ¿Qué estilos de partida te imaginas?** La panadería del pedo, la del café, la del perfeccionista que vive de la racha, la del estafador que cobra de más, la que todo lo quema...
> Le gustan todas las propuestas (la del pedo, la del perfeccionista, la del estafador y la del caos) y quiere más. Idea suya: varios caminos, con mezclas híbridas, tipo «árbol de habilidades».
>
> Candidatos, le gustan los ocho: pedo, perfeccionista, estafador, caos, secta del Dios del Pan (ofrendas y milagros), enchufados (ayudantes inútiles), cafeína (todo más rápido y mejor pagado) e insalubre (lo sucio da poder, hasta que llega el inspector). **Es pronto para cerrarlo:** se decidirá al final o según lleven las preguntas.

**3.4 ¿Cómo se consiguen?** Una de tres al azar, comprándolas, como premio de un jefe, de un cliente que paga en especie, de una ruleta en el váter...
> Tres cartas al azar entre turno y turno, cada una de un camino. Las del camino que ya se sigue salen más, y al tener dos aparecen cartas híbridas.

**3.5 ¿Quién las trae?** Pansin desde el baño, un vendedor ambulante turbio, los tres enanos, el Dios del Pan, un catálogo que asoma por debajo de la puerta...
> Pansin, desde el váter: tiene montada allí una pequeña tienda de mejoras, y el jugador puede verla de alguna manera. La vista exacta se decide al final.

**3.6 ¿Te gustan los pactos: algo muy bueno a cambio de algo malo?** «Cobras el doble, pero siempre a oscuras». «Un reintento más, pero los clientes hablan en valenciano».
> Sí, de vez en cuando: una carta especial, cada pocos turnos, que se reconoce a la vista.

**3.7 ¿Las mejoras cambian cómo se juegan los microjuegos?** Un rodillo que amasa solo, un cuchillo que corta dos veces, un imán para empaquetar... Es lo que más se nota al jugar y también lo más caro: hay que adaptar microjuego a microjuego.
> Unas pocas; el número exacto se irá viendo. Habrá mejoras de varios tipos.

**3.8 ¿Se ven en la tienda?** Que al final esté irreconocible, llena de trastos: ¿parte de la gracia o demasiado ruido?
> Solo las importantes: las locas y los pactos dejan huella en la tienda. El resto, iconos pequeños.

**3.9 ¿Hay límite?** ¿Se acumulan todas, o hay huecos y toca renunciar a una para coger otra?
> Sin límite, estilo *The Binding of Isaac*: todo se acumula y las repetidas suben de nivel. Si al probarlo se descontrola, se podría limitar solo las locas, como en *Hades*.

**3.10 Si Pansin tiene una tienda en el váter, ¿las cartas se pagan?** ¿Para qué sirve el dinero en el infinito?
> Una carta es siempre gratis. Con dinero se compra otra o se cambian las tres.

---

## 4. La variedad

**4.1 ⭐ ¿Qué debería ser distinto en cada partida?** Los productos que se venden, los clientes que vienen, los microjuegos que salen, los jefes, los sucesos, el lugar...
> Los turnos con norma absurda y el lugar. Idea suya: **la panadería se mueve entre dimensiones, y cada una tiene sus reglas.** Ver «Por detallar».

**4.2 ¿Eliges tu carta?** Empezar con dos productos e ir añadiendo o quitando sería como construir una baraja: los microjuegos que más juegas los decides tú.
> Se empieza con pocos, y cada dimensión pone los suyos. «Como tenemos tiempo, podemos diseñar productos y microjuegos con calma. Prima la variedad siempre.» *(Ojo: el GDD §6.7 daba por cerrados los microjuegos con la cuarta tanda.)*

**4.3 ¿Los clientes deberían tener reglas propias aquí?** La abuela trae a otra abuela, el niño toca los botones, los de la gabardina piden tres cosas a la vez...
> Unos pocos especiales, que se reconozcan al verlos; la mayoría sigue igual. *(Ojo: hoy el GDD §5.4 reserva las reglas propias para los jefes.)*

**4.4 ¿Hay turnos con una norma absurda?** «Hoy todos son monjas», «hoy se paga en gallinas», «inspección de sanidad», «Pansin atiende y tú vas al baño»...
> Sí: marcó los turnos con norma absurda en 4.1. Falta ver cómo encajan con las reglas de cada dimensión.

**4.5 ¿Cambia el lugar?** Panadería en la playa, en el espacio, en el infierno, en los mundos de los jefes. ¿Solo de fondo, o con sus propias reglas?
> Sí, y con sus propias reglas: es la idea de las dimensiones (ver «Por detallar»).

**4.6 ¿Versiones raras de los microjuegos que ya hay?** Hornear tres cosas a la vez, dos microjuegos en pantalla, uno al revés, uno gigante. Sale mucho más barato que hacerlos nuevos.
> La física de la dimensión cambia los microjuegos: sin gravedad, la masa flota; en el infierno, todo se quema antes; en el sueño, va a cámara lenta... No marcó dos a la vez, gigantes o minúsculos, ni mezclados.

**4.7 ¿Hay sucesos muy raros, que salgan en una de cada cincuenta partidas?** ¿Cuál sería el tuyo?
> Sí. Candidatos: se cruzan los siete jefes en la cola y discuten; la dimensión sin terminar, con garabatos y clientes en boceto; y Pansin atiende mientras el jugador va al baño.

---

## 5. El ritmo y la dificultad

**5.1 ⭐ ¿Cómo aprieta cuando la velocidad llega al tope?** Menos paciencia, más cola, recetas más largas, sabotajes a la vez, normas que se acumulan...
> Con dimensiones más hostiles: cuanto más lejos se viaja, peores son las reglas, y al final se juntan dos.
>
> *Duda de Claude:* las dimensiones son limitadas y el modo no. Quizá haga falta además algo que suba siempre, como la impaciencia.

**5.2 ¿La tensión sube sin parar, o por olas: apretón, respiro, apretón mayor?**
> Por olas: apretón, respiro y un apretón mayor. Al llegar a una dimensión nueva afloja un poco, para entender sus reglas.

**5.3 ¿Se nota que tus mejoras te hacen poderoso?** ¿Quieres un rato de «soy un dios del pan» antes de que todo se hunda?
> Sí: un buen rato arrasando, unos cuantos turnos, y luego las dimensiones te alcanzan y todo se hunde.

**5.4 ¿El jugador puede buscarse problemas a cambio de premio?** Aceptar un pedido imposible, abrir una segunda cola, llamar a un jefe antes de tiempo...
> Sí, de tres formas: elegir una dimensión peligrosa con mejor premio, aceptar un encargo imposible (se puede decir que no) y provocar a un jefe para que venga antes y más cabreado.

**5.5 ¿Cuánto dura lo que no es jugar?** Elegir, leer, ver animaciones. ¿Hasta cuántos segundos aguantas antes de querer saltarlo?
> Unos 15 s de momento; se ajustará en una partida de prueba.

**5.6 ¿Empezar de nuevo tiene que ser instantáneo?** ¿Se pueden saltar los primeros turnos cuando ya se dominan?
>

---

## 6. Los jefes

**6.1 ⭐ Con el enfoque roguelite, ¿qué papel te convence?** Última oportunidad, visitas, final de cada tramo, un encuentro que tú eliges, o una mezcla.
> Última oportunidad y visitas a la cola. Descartó que cada jefe fuera el dueño de su dimensión, que era la recomendación de Claude. En 5.4 le gustó además poder provocarlos.

**6.2 ¿Qué te llevas al ganarles?** Reputación, una mejora única con su personalidad (el humo del pirata, el dado del gigante), que se queden a ayudarte...
> Una carta con su manía, **de un solo uso**.

**6.3 ¿Y si pierdes?** ¿Se acaba, te quitan una mejora, te dejan una maldición, se guardan la revancha?
> Si se pierde contra el jefe de la última oportunidad, se acaba la partida. Hay una por partida, y alguna carta o pacto raro puede dar otra.

**6.4 ¿Pueden ser aliados?** El informático cierra ventanas por ti, el dormilón duerme a la cola, el gigante lanza palomas a los que protestan...
>

**6.5 ¿Se acuerdan de ti?** ¿De otras partidas, o solo de esta?
>

**6.6 ¿Una segunda versión de cada juego, para quien ya los ha ganado?** ¿O dos jefes a la vez?
> Idea suya: crear más fases para los jefes que hay y añadir jefes nuevos.
> *Orden que propone Claude, sin decidir:* 1) visitas y cartas de los siete; 2) jefes nuevos solo de visita, sin juego largo ni mundo; 3) fases nuevas, salvo quizá una corta y más bestia al provocarlos.
>
> Sin nada claro: quizá los jefes nuevos podrían ser jefes de dimensión (ver «Por detallar»).

---

## 7. Pansin y el humor

**7.1 ¿Qué hace Pansin en el infinito?** Sigue en el baño, sale a ayudar, estorba, vende mejoras, es el jefe final...
>

**7.2 ¿Y si su barriga fuera una mecánica?** Una barra que se va llenando: puede ser un peligro, una bomba que sueltas cuando quieres, o las dos cosas.
> Le gusta como bomba y peligro a la vez: se suelta cuando se quiera, pero si se llena del todo, revienta sola. También le ha gustado bastante el pedo que manda la tienda a otra dimensión (ver «Por detallar»).

**7.3 ¿Cambia de dolencia en cada partida?** Gases, estreñimiento, hipo, sonambulismo. Cada una, con su forma de jugar.
> Le gustan las tres propuestas. Estreñimiento: la barriga se llena lentísima, pero al salir es apocalíptico. Hipo: muchas bombitas y sacudidas en vez de una grande. Sonambulismo: sale dormido, se cuela en los microjuegos y hay que devolverlo con cuidado.

**7.4 ¿Por qué es infinito?** ¿Hay una excusa? Es después de la boda, la hipoteca, un bucle temporal, el purgatorio de los panaderos, una pesadilla de Pansin por la fiebre...
> Un pedo que rompió el universo: tras el rescate, Pansin lo celebra comiendo de más y rasga la realidad. Quieren volver a casa, pero cada nuevo pedo los manda a otro sitio.

**7.5 ¿Cuál es la partida más ridícula que te imaginas?** Cuéntala como si acabaras de jugarla.
>

---

## 8. Volver a jugar

**8.1 ⭐ ¿Queda algo de una partida a otra?**
- Nada: solo el récord.
- Cosas nuevas que pueden salir: mejoras, clientes, normas.
- Ventajas permanentes, que te hacen más fuerte.
> Cada partida, incluso una mala, abre cosas nuevas que podrán salir (cartas, dimensiones, dolencias), sin dar ventajas permanentes. La primera ya tendría que traer mucho.

**8.2 ¿Qué te haría jugar la segunda partida nada más perder la primera?**
>

**8.3 ¿Hay cosas que coleccionar?** Un álbum de clientes, el recetario, mejoras descubiertas, muertes absurdas...
>

**8.4 ¿Retos o logros?** «Sobrevive 5 turnos sin hornear», «gana a un jefe a oscuras»...
>

**8.5 ¿Cómo se compite con los amigos?** Con el mismo reto del día para todos, una imagen del resultado para mandar por el grupo, o una tabla de récords. La tabla en línea necesita un servidor; las otras dos, no.
> Con una imagen para el grupo (turno, cartas y cómo has muerto), un desafío con código y el reto del día. Sin tabla en línea.
>
> *Nota de Claude:* retos y desafíos salen de compartir la semilla, pero tendrían que usar un contenido fijo, porque cada amigo habrá desbloqueado cosas distintas (8.1).

**8.6 ¿Qué se mide como récord?** Turnos, dinero, clientes servidos, racha, o una nota absurda que ponga Pansin.
> El turno, con un título absurdo que sale de cómo se ha jugado: «Turno 14 · Panadero radiactivo».

**8.7 ¿Se abre desde el principio o al terminar la historia?**
>

---

## 9. Los límites

**9.1 ¿Qué NO quieres que sea?** Lo que haría que dejara de ser *Pansin's Shitty Bakery*.
> Ni complicado de entender, ni serio o de números, ni otra historia más. *(No marcó «lento», aunque pidió pausas de unos 15 s.)*

**9.2 ¿Cuánto arte nuevo te apetece hacer?** Los iconos de las mejoras, los trastos y los lugares salen de ti, y es probable que eso marque el tamaño del modo más que el código.
> Pocas dimensiones muy cuidadas: unas 4 o 5 para empezar, con fondo propio y uno o dos clientes nuevos cada una. Luego se añaden de una en una.

**9.3 Si solo pudieras probar una idea de todo esto en una versión fea y rápida, ¿cuál sería?**
> Turnos cortos y cartas: turnos de unos 75 s con unas 10 cartas sin dibujo, sobre la tienda actual, para ver si apetece otro turno.

**9.4 ¿Qué se me ha olvidado preguntar?**
>

---

## Por detallar

*Ideas del autor que merecen su propia ronda, aparte de la batería.*

### La panadería entre dimensiones (2026-12-27)

La panadería se mueve entre dimensiones, y cada una tiene sus reglas. Hay que ampliarlo y detallarlo bien.

Para cuando toque, sin decidir:
- ¿Cada cuánto se viaja: en cada turno, cada tres, al ganar a un jefe?
- ¿Se elige el destino o toca al azar? ¿Se sabe antes qué regla tiene?
- ¿Qué cambia en cada una: la norma, los clientes, los productos, el dinero, los microjuegos?
- ¿Cómo viaja? **Al autor le ha gustado bastante el pedo interdimensional:** la barriga se llena y el pedo lanza la tienda a otra dimensión. ¿Lo provoca el jugador, pasa solo al llenarse, o las dos cosas?
- ¿Los siete mundos de los jefes, ya dibujados, son dimensiones? ¿Manda cada jefe en la suya?
- ¿Cuántas harían falta para que cada partida se sienta distinta?
- ¿Es también la excusa de que el modo sea infinito (7.4)?

**Respuestas de la ronda (2026-12-28):**
- **Lo mínimo de una dimensión:** una sola regla fuerte que se nota al instante y sin leer, con su fondo. Afecta a la tienda y a unos pocos microjuegos. Clientes y productos propios se añaden después.
- **Mundos candidatos:** *sin gravedad* (todo flota), *mundo al revés* (llegan furiosos y se calman esperando, quieren el pan quemado, piden dinero) y *mundo de los panes* (los clientes son panes y piden personas). No marcó el mundo gigante.
- **El primero que se desarrolla:** sin gravedad. Los otros dos esperan su turno.
- **Sin gravedad, microjuegos:** primero tres. *Servir café:* el café flota en bolas y se caza con la taza. *Equilibrar:* las piezas se van volando y hay que juntarlas. *Espolvorear:* el azúcar sale disparado y empuja el azucarero al lado contrario.
- **Sin gravedad, la tienda:** los clientes flotan, algunos de lado o boca abajo; el que pierde la paciencia se va elevando, y su altura dice cuánto le queda (se le puede bajar de un tirón una vez); y los gases de Pansin empujan la tienda y la cola hacia un lado.
- **Sin gravedad, el sitio:** una órbita de basura espacial. Por la ventana pasan váteres, rollos de papel, baguettes congeladas y una vaca.
- **Estancia:** tres turnos por dimensión, que forman una ola: aprender la regla, disfrutarla y el apretón.
- **El salto:** lo suelta el jugador. La barriga tiembla, sale un botón enorme y se machaca: cuanto más se aprieta, más bestia es el pedo. La tienda se deforma y aparece en otro sitio. Unos 5 s.
- **El destino:** al azar mientras haya dos o tres dimensiones, sin repetir en la misma partida. Elegir entre dos, con la peligrosa mejor pagada (5.4), se añadiría cuando haya más.
- **El principio:** en casa, un par de turnos normales para calentar y coger las primeras cartas. Así el primer salto sorprende.

### Jefes nuevos (2026-12-27)

El autor no lo tiene claro: quizá los jefes nuevos podrían presentarse como **jefes de dimensión**. Encajaría con 6.1 si los siete actuales son los que irrumpen (visitas y última oportunidad) y los nuevos mandan cada uno en la suya.

Para cuando toque, sin decidir:
- ¿Toda dimensión tiene jefe, o solo algunas?
- ¿Tienen juego largo, como los siete, o algo más corto?
- ¿Cuántos son asumibles? Cada jefe completo pide dibujos, voz, música, mundo y juego.
- ¿Son también amigos del autor?

### Las cartas (2026-12-28)

Las 10 primeras, para el escalón 1: solo usan lo que ya existe en la tienda.

- **Condición:** nada que pida mecánicas ni dibujos nuevos. El autor quiso empezar esta ronda tras ver los escalones.
- **Dos caminos para empezar:** perfeccionista (la racha) y caos (temblores, apagones y falta de papel). Unas 4 cartas de cada uno y 2 híbridas.
- **Perfeccionista:** *«Hoy invita la casa»* (cada 7 perfectos seguidos, el siguiente pedido se sirve solo y perfecto), *«Aquí no ha pasado nada»* (el primer fallo de cada turno no rompe la racha) y *«Público entregado»* (cada 5 perfectos seguidos, la cola aplaude y recupera la paciencia). No marcó «Sin techo» (racha sin tope).
- **Caos, primera tanda:** *«Llueven monedas»* (cada temblor sacude los bolsillos de la cola y se les caen monedas). No marcó «A oscuras se cobra más», «Ya que estamos» ni «Nunca viene solo». *Pista:* gustan las cartas que se ven y dan risa, no las de cuentas.
- **Caos, segunda tanda, sin contestar:** *«Apagón discoteca»* (sin luz, la cola baila y nadie pierde paciencia), *«Todos al suelo»* (cada temblor tira a la cola y se le olvida el enfado), *«El rollo de oro»* (al lanzarle papel a tiempo, Pansin devuelve algo por encima de la puerta) y *«Efecto rebote»* (al fallar, el producto da en la cara a otro cliente, que se lo come y paga).
- **Todas las cartas de esta lista son provisionales.** El autor quiere definir primero **la esencia de cada camino**, y seguir después con las cartas.
- **Siguiente paso:** la esencia de los ocho caminos: pedo, perfeccionista, estafador, caos, secta del Dios del Pan, enchufados, cafeína e insalubre.

### Escalones (propuesta de Claude, sin decidir)

Cada escalón se juega antes de empezar el siguiente. Si uno no divierte, se arregla o se para ahí.

1. **Turnos y cartas:** la tienda de siempre, turnos de unos 75 s y unas 10 cartas sin dibujo. ¿Apetece otro turno?
2. **La barriga y el salto:** la barra de gas, la bomba y el pedo interdimensional, que de momento lleva a la misma tienda. ¿Hace gracia soltarlo?
3. **Sin gravedad:** la órbita, los clientes que flotan y los tres microjuegos. ¿Se nota en las manos?
4. **La partida entera:** la tienda de Pansin en el váter, la última oportunidad, el récord y la imagen para el grupo. Primera versión para los amigos.
5. **De uno en uno:** el mundo de los panes, el mundo al revés, visitas de jefes, pactos, dolencias, más caminos, llegar a casa, jefes nuevos...

---

## Ideas sueltas

*Todo lo que se te ocurra y no conteste a ninguna pregunta.*

-
