import { money } from './money';

/** Textos visibles del juego (ESPECIFICACIONES §9). Las cantidades de dinero, siempre con `money`. */
export const es = {
  loading: 'Cargando…',
  rotateDevice: 'Gira el dispositivo para jugar',
  actionButton: '¡YA!',
  microgameSuccess: '¡BIEN!',
  microgameFailure: '¡PUAJ!',
  /** El día: presentación, avisos y evaluación. */
  day: {
    title: (day: number) => `Día ${day}`,
    /** Los datos del cartel de cada día. */
    facts: { goal: 'objetivo', time: 'hasta cerrar' },
    reputation: 'REPUTACIÓN',
    open: 'Toca para abrir',
    goalReached: '¡Objetivo cumplido!',
    closed: 'CERRADO',
    rush: '¡HORA PUNTA!',
    /** Frases provisionales: las definitivas las pone el autor. */
    quake: '¡GRRROUUUM!\n¡AGÁRRATE!',
    paper: '¡NO QUEDA PAPEL!\n¡LÁNZAME ROLLOS!',
    throwPaper: (left: string) => `¡TÓCALOS! ${left}`,
    paperDelivered: '¡Salvado!',
    paperMissed: '¡HE USADO EL TUYO!',
    /** El día que se desbloquea la cola elegible. */
    chooseLesson:
      'Desde hoy puedes colar a quien te dé la gana. No es muy ético, pero me la suda. Toca a uno de los que esperan.',
    dwarfs: '¿Y ESE SEÑOR\nTAN ALTO?',
    clue: '¡SE LES HA CAÍDO\nUNA PISTA!',
    /** Lo que se oye: la cifra se queda en el cartel, que cantarla cero a cero no hay quien lo aguante. */
    robbedVoice: '¡ERAN ELLOS! ¡TE ROBAN!',
    robbed: (coins: number) => `¡ERAN ELLOS!\n¡TE ROBAN ${money(coins)}!`,
    dwarfsAway: '¡ERAN ELLOS!',
    blackout: '¡SE FUE LA LUZ!\n¡Y YO AQUÍ!',
    rushTips: 'PROPINAS x2',
    tip: (amount: number) => `propina +${money(amount)}`,
    passed: 'Superado',
    failed: 'Suspendido',
    /** El resumen, en papel higiénico. */
    ofGoal: (goal: number) => `de ${money(goal)}`,
    ransomLabel: 'Rescate',
    rows: {
      served: 'Servidos',
      perfect: 'Perfectos',
      lost: 'Perdidos',
      streak: (best: number) => `Mejor racha ×${best}`,
      stolen: 'Robado',
      clue: 'Pista: rebajado',
    },
    streak: (count: number) => `RACHA x${count}`,
    streakBroken: '¡A LA MIERDA!',
    repeat: 'Repetir el día',
    next: 'Siguiente día',
    toEnding: 'Pagar el rescate',
    copy: 'Copiar resumen',
    copied: 'Copiado',
    closeBox: 'Cerrar',
    /** Lo que dice Pansin al abrir cada día. Provisionales, salvo la primera. */
    openings: [
      'Yo estaré en el baño. No preguntes.',
      'Anoche cené lentejas. Si algo tiembla, no te asustes. Soy yo.',
      'Queda poco papel. Tendrás que traerme más cuando te lo pida.',
      'La luz parpadea. O soy yo, que me estoy yendo.',
      'Hoy tengo el cuerpo revuelto. Más.',
      'No te fíes de nadie. Y menos si es bajito.',
      'Es el último día. Hoy viene todo el barrio.',
    ],
    /** Los tres finales (GDD §2.1). Provisionales. */
    endings: {
      full: {
        title: 'Rescate completo',
        text: '¡Mi amada! ¡Has vuelto! Dame un abrazo… Espera. Ahora vengo.',
      },
      partial: {
        title: 'Rescate a medias',
        text: 'Me la devuelven por partes. De momento, el zapato.',
      },
      failed: {
        title: 'Rescate fallido',
        text: 'Se la quedan. Al menos ellos tienen dos baños.',
      },
    },
    restart: 'Empezar de nuevo',
    verdicts: {
      three: 'Demasiado bien. Me preocupa que no me necesites.',
      two: 'Aceptable. He visto salir cosas peores de mí.',
      missed: 'Con esto no rescatamos ni una magdalena.',
      reputation: 'Hay una denuncia y una pintada. Cerramos.',
    },
  },
  /** Lo que se les oye a los clientes, sin escribirlo en pantalla. Frases provisionales. */
  clients: {
    orders: {
      pan_rebanadas: 'Pan en rebanadas.',
      barra: 'Una barra de pan.',
      magdalena: 'Una magdalena.',
      tarta: 'Una tarta.',
      torre_profiteroles: 'Una torre de profiteroles.',
      cafe: 'Un café.',
      caja_rosquillas: 'Una caja de rosquillas.',
      brocheta: 'Una brocheta.',
      bocata: 'Un bocata de chorizo.',
      flotantes: '¡Caza mis bollos!',
      disparos: '¡Alto! ¡De aquí no pasas!',
      bombardeo: '',
      duelo: '',
      abrazo: '',
    },
    hurry: ['¡Que es para hoy!', '¿Me atiende o qué?', '¡Oiga, que tengo prisa!'],
    thanks: ['¡Gracias!', '¡Qué rico!', '¡Qué buena pinta!'],
    leaving: ['¡No vuelvo más!', '¡Qué asco de sitio!', '¡A la mierda!'],
  },
  /** El menú principal (GDD §2.3). El título va en inglés a propósito. */
  menu: {
    title: { pansin: "PANSIN'S", shitty: 'SHITTY', bakery: 'BAKERY' },
    story: 'Historia',
    infinite: 'Infinito',
    closed: 'Cerrado por obras',
    settings: 'Ajustes',
    soundOn: 'Sonido: sí',
    soundOff: 'Sonido: no',
    replay: 'Ver «Anoche»',
    back: 'Volver',
    credits: 'Créditos',
  },
  /** La licencia de la música obliga a citarla dentro del juego; el detalle, en `CREDITOS.md`. */
  credits: {
    music:
      'Música de Kevin MacLeod (incompetech.com): «Farting Around», «Goblin Tinker Soldier Spy», «Waunobe March», «Vadodora», «Spy Glass», «Minstrel Guild», «One-eyed Maestro», «Mega Hyper Ultrastorm», «Enchanted Valley» y «Final Count».\nLicencia Creative Commons Atribución 4.0: creativecommons.org/licenses/by/4.0. Fragmentos recortados.',
    sounds:
      'Sonidos de Freesound (freesound.org), recortados: ftpalad, calvinlee6806, unfa, vmgraw, fillsoko, lorenzgillner, rudmer_rotteveel, ssierra1202, kcjones321, startowerstudio, felixblume, 775noise, samuelgremaud, kuchtaa, greg_surr, georgesavic, billschaferjr, samanthacastleberry, frenkfurth y randbsoundbites.',
    rest: 'Letras: Ranchers, de Pablo Impallari y Brenda Gallo, y Baloo 2, de Ek Type (SIL OFL 1.1).\nHecho con Phaser, ZzFX, de Frank Force, y Pink Trombone, de Neil Thapen y Christian d’Heureuse (MIT).\nDibujos generados con IA y retocados.',
    close: 'Toca para volver',
  },
  /** La partida guardada: sus carteles del menú y sus avisos. Frases provisionales. */
  save: {
    continue: (day: number) => `Continuar, día ${day}`,
    ending: 'Ver el final',
    newGame: 'Partida nueva',
    confirm: 'Se borrará la partida guardada. ¿Seguro?',
    erase: 'Sí, borrar',
    cancel: 'No, volver',
    notices: {
      damaged: 'La partida guardada estaba rota. Se ha apartado una copia y toca empezar de cero.',
      damagedNoBackup:
        'La partida guardada estaba rota y no se ha podido copiar. Toca empezar de cero.',
      future:
        'Tu partida es de una versión más nueva del juego. No se toca: ahora no se guarda nada.',
      noStorage: 'El navegador no deja guardar: se puede jugar, pero se perderá al cerrar.',
    },
  },
  /** El jefe del día (GDD §6.3). Textos provisionales: las frases las pone el autor. */
  boss: {
    bell: '¡TILÍN, TILÍN!',
    /** Pansin, el primer día, recién cerrada la puerta y antes de la persiana. */
    missing: 'Un momento… Aquí falta alguien.',
    /** Las onomatopeyas de la persiana: cada golpe y la cerradura. */
    shutter: { knock: '¡PUM!', clack: '¡CLAC!' },
    /** `quirk`: lo que se lee cuando sale su manía y se pierde un trozo. */
    cast: {
      alcalde: {
        name: 'EL PRESIDENTE',
        summary: 'Presidente',
        rules: 'Cada acierto pone un trozo de su estatua. Él se la va comiendo, y si fallas, más.',
        enter:
          "A vore, xiquet: hui tenim l'aniversari de l'associació de veïns i volia una estàtua de xocolate de mi mateix. Soc molt bon president. Molt bonic. Molt guapo.",
        won: 'De categoría.',
        lost: 'Me ha sabido a poco. Como su servicio.',
        quirk: '¡ÑAM!',
        completed: '¡ESTATUA LISTA!',
      },
      bohemio: {
        name: 'EL BOHEMIO',
        summary: 'Bohemio',
        rules:
          'Cada acierto llena su cubo de pollo. Sus carcajadas tiran trozos, y si fallas, más.',
        enter:
          'Sí, sí, ya sé que esto es una panadería, pero… ¡Hoy es lunes de pechugones! ¡Quiero mis pechugones!',
        won: '¡JAJAJA! ¡Qué cubo! Me lo llevo puesto.',
        lost: '¡JAJAJA! ¡Si no hay ni un pechugón!',
        quirk: '¡JAJAJA!',
        completed: '¡CUBO LLENO!',
      },
      escritor: {
        name: 'EL ESCRITOR',
        summary: 'Escritor',
        rules:
          'Cada acierto rellena su bellota. Lo que él escribe te quita trozos, y si fallas, más.',
        enter:
          'Quiero una bellota muy esotérica. Se clarifica la verdad. La quiero rellena de caramelo. Y ya sabes, Zozar siente, paga al volever.',
        won: 'Se clarifica la verdad. Me voy a poner las botas.',
        lost: 'Lo sabía. Lo escribí en el capítulo uno.',
        quirk: '¡PLOT TWIST!',
        completed: '¡BELLOTA LISTA!',
      },
      gigante: {
        name: 'EL GIGANTE VERDE',
        summary: 'Gigante',
        rules:
          'Cada acierto añade algo a su partida. Sus palomas te quitan trozos, y si fallas, más.',
        enter:
          'No sé lo que me apetece, pero quiero que sea progresivo y casi inexistente. ¿Qué dices tú, cari? Bah, tiraré dado de veinte, a ver qué toca.',
        won: 'Tirada perfecta. Te dejo vivir.',
        lost: 'Has sacado un uno… Mal asunto.',
        quirk: '¡PALOMA VA!',
        completed: '¡A JUGAR!',
      },
      pirata: {
        name: 'EL PIRATA',
        summary: 'Pirata',
        rules: 'Cada acierto avanza su pedido. Su tos lo deshace, y si fallas, más.',
        enter:
          'Tengo un hambre que alucinas pepinillos. Ponme todo lo que tengas mientras me lío el canuto. Voy a pegar una digievolución que flotas.',
        won: 'Dabuti. Con esto y un canuto… no sé rimar.',
        lost: 'Esta será tu última brisa.',
        quirk: '¡COF, COF!',
        completed: '¡PEDIDO LISTO!',
      },
      informatico: {
        name: 'EL INFORMÁTICO',
        summary: 'Informático',
        rules:
          'Cada acierto añade algo a su ramen. Sus ventanas te quitan trozos, y si fallas, más.',
        enter:
          'Me he hecho daño en la espalda y no puedo jugar a pádel, así que me voy a llevar un ramen doble to pa mí.',
        won: '¡Logro desbloqueado: cena!',
        lost: '¿Has probado a apagarlo y volverlo a encender?',
        quirk: '¡ERROR!',
        completed: '¡RAMEN LISTO!',
      },
      dormilon: {
        name: 'EL DORMILÓN',
        summary: 'Dormilón',
        rules:
          'Cada acierto acerca su sueño. Si se revuelve, se esfuma un trozo, y si fallas, más.',
        enter:
          'Me he quedado sin ideas para poner aquí. Me da pereza pensar. Ya te imaginas el resto, dormilón, tal… Ale.',
        won: 'Zzz… justo ese… zzz…',
        lost: 'Zzz… eso era una pesadilla… zzz…',
        quirk: '¡ZZZ!',
        completed: '¡SUEÑO CUMPLIDO!',
      },
    },
    /** El juego de esculpir su estatua: órdenes cortas, que se lean de un vistazo. */
    sculpture: {
      rules: 'Golpea donde te diga. Si saca el tenedor, ¡manotazo!',
      orders: {
        pedestal: '¡Más pedestal!',
        shoes: '¡Lustre los zapatos!',
        trousers: '¡Alise el pantalón!',
        belly: '¡Menos barriga!',
        chest: '¡Más pecho!',
        face: '¡Menos papada!',
        quiff: '¡Más tupé!',
      },
      not: {
        pedestal: '¡El pedestal NO!',
        shoes: '¡Los zapatos NO!',
        trousers: '¡El pantalón NO!',
        belly: '¡La barriga NO!',
        chest: '¡El pecho NO!',
        face: '¡La papada NO!',
        quiff: '¡El tupé NO!',
      },
      wrong: '¡AHÍ NO!',
      slap: '¡ZAS!',
      sheet: '¡A inaugurarla! ¡Tire de la sábana!',
      reveal: '¡OOOH!',
      /** El intermedio: su discurso antes de inaugurarla. Las frases son provisionales. */
      intermission: {
        gag: '¡EJEM, EJEM!',
        lines: [
          'Vecinos: hoy este barrio recibe lo que más necesitaba: a mí, en chocolate.',
          'No pensaba hacerme un monumento. Lo pensé, lo encargué y aquí está.',
          'Que conste en acta: el parecido es asombroso y la modestia, enteramente mía.',
        ],
        next: 'AHORA: ¡a inaugurarla! Arrastra el dedo para tirar de la sábana.',
        skip: 'TOCA PARA SEGUIR',
      },
      /** El bis: las palomas. */
      encore: {
        shout: '¡BIS!',
        prize: (max: number) =>
          `¡PALOMAS! Tócalas antes de\nque se posen: hasta ${money(max)} monedas`,
        counter: (extra: number, max: number) => `EXTRA +${money(extra)} de ${money(max)}`,
        full: '¡EXTRA A TOPE!',
        catch: (coins: number) => `+${money(coins)}`,
        /** Con el extra ya lleno, se siguen espantando por gusto. */
        enough: '¡FUERA!',
        /** Lo que grita mientras tanto, y cuando una se posa. */
        outrage: ['¡Fuera, ratas con alas!', '¡Que es un monumento oficial!', '¡GUARDIAS!'],
        landed: ['¡INDIGNANTE!', '¡En mi tupé NO!', '¡Eso va a la multa!'],
      },
    },
    /**
     * «Tacha la frase», el juego del escritor. Las frases son provisionales: basta con editar estas listas.
     * `word` es la que hay que tachar. Máximo 5 palabras y 26 letras, y cada una con su punto al final.
     */
    escritor: {
      rules: 'Lo que escribe se cumple. Tacha la palabra peligrosa antes del punto.',
      hints: {
        learn: 'Pasa el dedo por la palabra roja',
        twist: 'Ahora lee: no todo se tacha',
        finale: 'Arrastra «…al» detrás de «Fin»',
      },
      threats: [
        { text: 'Entonces cayó un piano.', word: 'piano' },
        { text: 'De pronto llovió un yunque.', word: 'yunque' },
        { text: 'Del techo bajó una vaca.', word: 'vaca' },
        { text: 'Un rayo partió la mesa.', word: 'rayo' },
        { text: 'Estalló un volcán debajo.', word: 'volcán' },
        { text: 'Llegó una ola de natillas.', word: 'ola' },
        { text: 'Aterrizó un sofá furioso.', word: 'sofá' },
        { text: 'Rodó un queso enorme.', word: 'queso' },
        { text: 'Se desplomó la luna.', word: 'luna' },
        { text: 'Cayó un armario de luto.', word: 'armario' },
        { text: 'Pasó un tren sin frenos.', word: 'tren' },
      ],
      thieves: [
        { text: 'Entró un mapache.', word: 'mapache' },
        { text: 'Apareció un ministro.', word: 'ministro' },
        { text: 'Llegó su cuñado con gula.', word: 'cuñado' },
        { text: 'Asomó un pulpo goloso.', word: 'pulpo' },
        { text: 'Volvió la abuela ninja.', word: 'abuela' },
        { text: 'Trepó una ardilla ladrona.', word: 'ardilla' },
        { text: 'Se coló un crítico.', word: 'crítico' },
      ],
      harmless: [
        'Y salió el sol.',
        'El gato bostezó un poco.',
        'Olía a pan recién hecho.',
        'Nadie dijo nada.',
        'Era un martes cualquiera.',
        'Él suspiró con calma.',
      ],
      wrong: '¡ESA NO!',
      saved: '¡TACHADO!',
      caught: '¡FUERA!',
      stolen: '¡AL SACO!',
      twist: '¡AHORA LEE!',
      ending: '…al',
      fin: 'Fin',
      final: '¡FINAL!',
      slam: '¡PLAM!',
    },
    /** El juego de src/bossgames/bohemio. */
    bohemio: {
      rules:
        'Caza con el cubo los muslos que saltan de la sartén. Si la carcajada lo llena de pelos, bárrelos con el dedo.',
      hints: {
        learn: 'LLEVA EL CUBO A LA SOMBRA',
        twist: '¡QUE NO CAIGAN!',
        hairy: '¡BARRE LOS PELOS DEL CUBO!',
        finale: '¡TOCA AL POLLO PARA PLANTARLE EL CUBO!',
      },
      warn: '¡JA…!',
      laugh: '¡JA! ¡JA! ¡JA!',
      piece: '¡+1 TROZO!',
      bounced: '¡BOING!',
      spoiled: '¡PUAJ! UNO MENOS',
      clean: '¡LIMPIO!',
      exit: 'SALIDA',
      /** El intermedio: su carcajada, una de sus frases y lo que toca en el final. */
      intermission: {
        gag: '¡JAJAJAJA!',
        lines: [
          '¿Siete trozos? ¡Eso es mi merienda! ¡Que venga el postre!',
          '¡Huele tan bien que me río solo! Bueno, solo ya me reía.',
          '¡Un cubo sin pollo entero no es un cubo, es un aperitivo!',
        ],
        next: 'AHORA: se escapa un pollo entero. ¡Tócalo 3 veces para taparlo con el cubo!',
        skip: 'TOCA PARA SEGUIR',
      },
      /** El bis: se atrapan pollos por monedas. */
      encore: {
        shout: '¡OTRA!',
        prize: (max: number) => `¡PREMIO! Toca los pollos:\nhasta ${money(max)} monedas más`,
        counter: (extra: number, max: number) => `EXTRA +${money(extra)} de ${money(max)}`,
        full: '¡EXTRA A TOPE!',
        catch: (coins: number) => `+${money(coins)}`,
        /** Con el extra ya lleno, se sigue atrapando por gusto. */
        enough: '¡JA!',
      },
      /** Lo que dice el pollo entero. */
      chicken: {
        start: '¡YO AL CUBO NO!',
        slips: ['¡NI HABLAR!', '¡SOY UN ARTISTA!'],
        pinned: '…vale.',
        fled: '¡AHÍ OS QUEDÁIS!',
      },
    },
    /** El juego de src/bossgames/pirata. */
    pirata: {
      rules:
        'Repasa con el dedo la silueta de puntos para hacer señales de humo. Si tose, frota los borrones.',
      hints: {
        learn: 'REPASA LOS PUNTOS CON EL DEDO',
        twist: '¡RÁPIDO, QUE HACE VIENTO!',
        blots: '¡FROTA LOS BORRONES!',
        reply: 'CONTESTA EL OTRO BARCO…',
        finale: '¡DEVUÉLVESELA! REPASA LA MANO',
      },
      coughWarn: '¡COF…!',
      cough: '¡COF! ¡COF!',
      wind: '¡VIENTO!',
      sent: '¡ENVIADO!',
      piece: '¡+1!',
      clean: '¡LIMPIO!',
      spoiled: '¡UNO MENOS!',
      offended: '¡¿PERDONA?!',
      answered: '¡TOMA!',
      drowned: 'Se la ha llevado el viento…',
      order: 'PEDIDO',
      /** El intermedio: su tos, una de sus frases y lo que toca en el final. */
      intermission: {
        gag: '¡COF, COF, COF!',
        lines: [
          'Siete señales. Con tanto humo no veo ni el mar. Qué más da.',
          'El otro capitán me debe un chocolate. Y un saludo. Qué pereza.',
          'He cruzado siete mares para esto. Para humo.',
        ],
        next: 'AHORA: el otro barco contesta una grosería. ¡Devuélvesela más grande!',
        skip: 'TOCA PARA SEGUIR',
      },
      /** El bis: se revientan aros de humo por monedas. */
      encore: {
        shout: '¡OTRA!',
        prize: (max: number) => `¡PROPINA! Revienta los aros:\nhasta ${money(max)} monedas más`,
        counter: (extra: number, max: number) => `EXTRA +${money(extra)} de ${money(max)}`,
        full: '¡EXTRA A TOPE!',
        catch: (coins: number) => `+${money(coins)}`,
        /** Con el extra ya lleno, se sigue reventando por gusto. */
        enough: 'Bah.',
      },
    },
    /** El juego de src/bossgames/gigante. */
    gigante: {
      rules: 'Lanza el dado y supera lo que salga. Las palomas, tíraselas de vuelta.',
      roll: '¡LANZA!',
      orders: {
        attack: '¡ATACA!',
        open: '¡ABRE!',
        spell: '¡HECHIZO!',
        fumble: '¡SUJETA!',
        crit: '¡CRÍTICO!',
      },
      fumble: '¡PIFIA!',
      done: '¡HECHO!',
      failed: '¡AY!',
      pigeons: '¡PALOMAS!',
      sendBack: '¡DE VUELTA!',
      returned: '¡TOMA!',
      ripped: '¡RAS!',
      push: '¡EMPUJA!',
      win: '¡VEINTE!',
      hints: {
        ready: 'Agarra el dado y suéltalo',
        attack: 'Dale al bicho',
        open: 'Arrastra cada cerrojo hasta el final',
        spell: 'Une las runas: 1, 2, 3, 4',
        fumble: '¡Toca sin parar!',
        crit: 'Trozo de regalo',
        finale: 'Toca el dado cuando vaya a pararse',
      },
      /** El intermedio: él, solemne como director de juego; ella, harta. Luego, lo que toca en el final. */
      intermission: {
        gag: '¡SILENCIO!',
        lines: [
          'ÉL: La última tirada decidirá el destino del reino.\nELLA: Que tires YA, pesado.',
          'ÉL: Siete reliquias reunidas. Que hablen los dados.\nELLA: Tres horas llevas hablando tú.',
          'ÉL: Como director de juego, declaro: a vida o muerte.\nELLA: Declaro que tengo hambre.',
        ],
        next: 'AHORA: ¡empuja el dado\nhasta el 20! Tócalo\ncada vez que vaya\na pararse.',
        skip: 'TOCA PARA SEGUIR',
      },
      /** El bis: el reparto del tesoro, llueven dados y se cazan los 20. */
      encore: {
        shout: '¡BOTÍN!',
        prize: (max: number) =>
          `¡A repartir el tesoro! Toca los 20:\nhasta ${money(max)} monedas más`,
        counter: (extra: number, max: number) => `EXTRA +${money(extra)} de ${money(max)}`,
        full: '¡EXTRA A TOPE!',
        catch: (coins: number) => `+${money(coins)}`,
        /** Con el extra ya lleno, se sigue cazando por gusto. */
        enough: '¡20!',
        /** Se ha tocado un dado con otro número. */
        bah: '¡bah!',
      },
    },
    /** El juego de src/bossgames/informatico. */
    informatico: {
      rules:
        'Arrastra al cuenco lo que pide la nota y haz su gesto. Cierra sus ventanas con la X: si se llena de avisos, ¡ERROR!',
      names: {
        broth: 'CALDO',
        noodles: 'FIDEOS',
        egg: 'HUEVO',
        nori: 'ALGA',
        naruto: 'NARUTO',
        scallion: 'CEBOLLETA',
        pork: 'CERDO',
      },
      now: 'AHORA',
      later: 'LUEGO',
      drag: 'AL CUENCO',
      gestures: { hold: '¡MANTÉN PULSADO!', stir: '¡REMUEVE!', tap: '¡DALE GOLPES!' },
      wrong: '¡ESO NO!',
      full: '¡MEMORIA LLENA!',
      dodged: '¡UY!',
      /** Las ventanas emergentes: `title` en la barra (16 letras) y `body` dentro (unas 40). */
      popups: [
        { title: 'ACTUALIZANDO', body: 'Quedan 3 minutos. Desde el martes.' },
        { title: 'DESCARGA', body: 'Va por el 99 %. Desde ayer.' },
        { title: 'COOKIES', body: '¿Aceptas cookies? Son de chocolate.' },
        { title: 'ABUELA', body: 'Tu abuela está en línea.' },
        { title: '¡PREMIO!', body: 'Eres el visitante 1 000 000 de la panadería.' },
        { title: 'ANTIVIRUS', body: 'Virus detectado: huele a pan.' },
        { title: 'BATERÍA', body: 'Queda 1 %. Del cargador no sabemos.' },
        { title: 'LOGRO', body: 'Llevas 40 horas sin ducharte.' },
        { title: 'GREMIO', body: 'Tu gremio te espera para la mazmorra.' },
        { title: 'CONTRASEÑA', body: 'No puede ser "contraseña" otra vez.' },
        { title: 'IMPRESORA', body: 'No hay impresora. Error de impresora.' },
        { title: 'OFERTA', body: 'Solteros de masa madre cerca de ti.' },
        { title: 'REINICIAR', body: '¿Ahora o dentro de un ratito molesto?' },
        { title: 'ANIME', body: 'El capítulo 1043 es todo relleno.' },
      ],
      /** El final: la primera siempre sale; las otras dos, de `questions`. */
      lastQuestion: { text: '¿Seguro que quieres ganar?', yes: true },
      questions: [
        { text: '¿Quieres NO perder?', yes: true },
        { text: '¿Cancelar la cena?', yes: false },
        { text: '¿Borrar el ramen para siempre?', yes: false },
        { text: '¿Guardar la partida?', yes: true },
        { text: '¿Salir SIN cobrar?', yes: false },
        { text: '¿Dejar de ganar?', yes: false },
      ],
      yes: 'SÍ',
      no: 'NO',
      dialogTitle: 'AVISO FINAL',
      /** El intermedio: su alegría, una de sus frases y lo que toca en el final. */
      intermission: {
        gag: '¡NIVEL FINAL!',
        lines: [
          '¡Siete de siete! ¡Combo perfecto! Yo el mío lo perdí en el tutorial.',
          '¡Jiji! Ahora suena la música épica y el héroe lee la letra pequeña.',
          '¡Qué ramen! Tiene más nivel que mi mago, y lo subo desde primavera.',
        ],
        next: 'AHORA: 3 preguntas. ¡LEE bien los botones, que hacen trampa! El grande y verde suele mentir.',
        skip: 'TOCA PARA SEGUIR',
      },
      /** El bis: se revientan ventanas por monedas. */
      encore: {
        shout: '¡REPLAY!',
        prize: (max: number) =>
          `¡VENGANZA! Revienta las ventanas\ntocando donde sea: hasta ${money(max)} más`,
        counter: (extra: number, max: number) => `EXTRA +${money(extra)} de ${money(max)}`,
        full: '¡EXTRA A TOPE!',
        catch: (coins: number) => `+${money(coins)}`,
        /** Con el extra ya lleno, se sigue reventando por gusto. */
        enough: '¡PUM!',
      },
      hung: 'SISTEMA COLGADO',
      hungHint: ':(  Respuesta incorrecta.',
      final: '¡COMPILADO!',
    },
    /** El juego de src/bossgames/dormilon. */
    dormilon: {
      rules: 'Adivina qué sueña y toca su carta: cuanto antes, más paga.',
      hints: {
        learn: 'TOCA LO QUE ESTÁ SOÑANDO',
        twist: 'TOCA LAS DOS COSAS',
        finale: '¡APAGA LOS DESPERTADORES!',
      },
      things: {
        cruasan: 'CRUASÁN',
        tetera: 'TETERA',
        pez: 'PEZ',
        calcetin: 'CALCETÍN',
        paraguas: 'PARAGUAS',
        cactus: 'CACTUS',
        pato: 'PATO',
        zapato: 'ZAPATO',
        llave: 'LLAVE',
        seta: 'SETA',
        sombrero: 'SOMBRERO',
        gafas: 'GAFAS',
        patas: 'PATAS',
        alas: 'ALAS',
        ruedas: 'RUEDAS',
        cuernos: 'CUERNOS',
      },
      worth: 'PAGA',
      guessed: '¡ESO ERA!',
      picked: '¡Y ALGO MÁS!',
      wrong: '¡SE REVUELVE!',
      gone: 'SE LE ESCAPA…',
      twist: '¡SUEÑO REVUELTO!',
      noise: 'RUIDO',
      woke: '¡SE DESPIERTA!',
      final: '¡SIGUE SOÑANDO!',
      /** El intermedio: su ronquido, una de sus frases (dormido) y lo que toca en el final. */
      intermission: {
        gag: '¡ZZZ… RRRR!',
        lines: [
          'Zzz… siete sueños… y el octavo lo unto con mantequilla… zzz…',
          'Zzz… señor cruasán, baje del armario, que hoy es lunes… zzz…',
          'Zzz… yo no ronco… es la almohada, que está ensayando… zzz…',
        ],
        next: 'AHORA: suenan los despertadores. ¡Apágalos antes de que se despierte!',
        skip: 'TOCA PARA SEGUIR',
      },
      /** El bis: se cuentan ovejas de masa por monedas. */
      encore: {
        shout: 'zzz…\n¡otra…!',
        prize: (max: number) => `\n¡PREMIO! Cuenta ovejas:\nhasta ${money(max)} monedas más`,
        counter: (extra: number, max: number) => `EXTRA +${money(extra)} de ${money(max)}`,
        full: '¡EXTRA A TOPE!',
        hint: '¡TÓCALAS CUANDO SALTAN!',
      },
    },
    start: 'Toca para empezar',
    timeUp: '¡SE ACABÓ!',
  },
  /** La historia del principio: el guion aprobado, al pie de la letra (PLAN, hito 1B). */
  /** La escena de entrada «Anoche» (GDD §2.2). Los ruidos del cuerpo son los de la historia. */
  anoche: {
    card: 'Anoche',
    shout: '¡PANSIIIN!',
    yes: '¡YA VOY!',
    no: '…No voy.',
    crickets: 'cri, cri',
    steps: 'tip, tip, tip',
    flush: '¡FLUSHHH!',
  },
  /** Los tres finales (GDD §2.1): la calle y la viñeta. Frases provisionales, salvo las del guion. */
  finale: {
    card: 'Siete noches después',
    counted: (coins: number, price: number) => `${money(coins)} de ${money(price)}`,
    /** Lo que dicen los enanos al acabar de contar. */
    full: {
      verdict: '¡Está todo! ¡Os la devolvemos!',
      lines: ['¡Mi amada! ¡Has vuelto!', 'Dame un abrazo.', '…Espera. Ahora vengo.'],
    },
    partial: {
      verdict: 'Aquí falta dinero…',
      lines: [
        'Su zapato. Todavía huele a ella. Y a pie.',
        'Hay una nota: «El resto, a plazos».',
        'A lo lejos: «¿¡A PLAZOS!? ¡VENID AQUÍ, CABEZONES!»',
      ],
    },
    failed: {
      verdict: '…¿Ya está?',
      lines: [
        'Se la quedan. Al menos ellos tienen dos baños.',
        'Le he puesto su lazo. Casi no se nota la diferencia.',
        'Ella tampoco paraba de comer.',
      ],
    },
  },
  story: {
    tap: 'Toca',
    busy: '…Ocupado.',
    kidnapped: '¡Putos críos cabezones! ¡Se la han llevado!',
    dwarfs:
      'Llegaron de noche, antes de que pudiera rellenarle el croissant. Treparon como putas arañas, joder.',
    heard: 'Quise salvar a mi amorcito, pero el lado oscuro ganó esa batalla.',
    ransom: '¡Y ahora me piden un pastón! Veintiséis millones de peñipuntos…',
    sevenDays: 'Joder, siete días… y yo sin poder salir del váter.',
    bookEnd: 'Y ya está. Vaya mierda de final.',
    offer: 'Oye, chaval… ¿Te importaría ayudarme?',
    no: 'No, la verdad',
    justBread: 'Solo quiero comprar una baguette',
    toWork: 'Me la suda, a currar.',
    hint: '¡Toca aquí, joder!',
    patience: 'Al que espera se le va poniendo roja la cara. Si se cabrea, se pira.',
    reputation:
      '¿Ves esto? Es la reputación de la tienda. Si la cagas, se pierde. Y sin papel, nos vamos a la mierda.',
    /** Si cambian el objetivo o la duración (`DAY`), cambia la frase: un test lo recuerda. */
    goal: 'Dos millones de peñipuntos al día… Sí, la inflación está fatal. Tienes tres minutos, después cerramos. No estoy para tanto trote.',
    streak:
      '¿Ya las tienes? Pues no pares: cada pedido sin cagarla paga más. Si fallas, a tomar por culo la racha.',
    run: 'Ale, pues ya sabes. ¡ME CAGO!',
    /** Tras el último portazo, bajito y desde detrás de la puerta. */
    stillThere: 'Mi pobre Eloise, qué pena más grande.',
    coffee: 'Ella me hacía el café por las mañanas. Negro como su bigote.',
    bringBack: 'Ayúdame a traerla de vuelta. …Y también papel. Sobre todo papel.',
    /** Los sonidos, escritos mientras no haya audio. */
    sounds: {
      steps: 'TAP, TAP, TAP',
      bell: '¡TILÍN!',
      cramp: 'GRRRUIC',
      fart: 'PRRRT',
      waterfall: 'CHOF CHOF',
      plop: '¡PLOF!',
      slam: '¡PLAM!',
      flush: '¡FLUSHHH!',
      crash: '¡CLONC!',
    },
  },
  /** Sustitutos de los microjuegos que faltan; solo en desarrollo (`?relleno=1`). */
  standIn: { instruction: '¡ELIGE!', success: 'ACERTAR', failure: 'FALLAR' },
  /** Onomatopeyas de "¡Espanta!". */
  espantar: { plaf: '¡PLAF!', pruu: '¡PRUU!', notThatOne: '¡ESA NO!' },
  /** Nombre e instrucción (1–3 palabras) de cada microjuego, por `id`. */
  microgames: {
    _plantilla: { name: '¡Dorado!', instruction: '¡DORADO!' },
    amasar: { name: 'Amasar', instruction: '¡AMASA!' },
    cortar: { name: 'Cortar', instruction: '¡CORTA!' },
    hornear: { name: 'Hornear', instruction: '¡SÁCALO!' },
    decorar: { name: 'Decorar', instruction: '¡DECORA!' },
    equilibrar: { name: 'Equilibrar', instruction: '¡EQUILIBRA!' },
    espantar: { name: 'Espantar palomas', instruction: '¡ESPANTA!' },
    buscar: { name: 'Objetos perdidos', instruction: '¡BUSCA!' },
    cobrar: { name: 'Cobrar', instruction: '¡COBRA!' },
    servir: { name: 'Servir café', instruction: '¡SIRVE!' },
    espolvorear: { name: 'Espolvorear', instruction: '¡ESPOLVOREA!' },
    empaquetar: { name: 'Empaquetar', instruction: '¡EMPAQUETA!' },
    aguantar: { name: 'Aguantar la puerta', instruction: '¡AGUANTA!' },
    ensartar: { name: 'Ensartar', instruction: '¡ENSARTA!' },
    clasificar: { name: 'Control de calidad', instruction: '¡CLASIFICA!' },
    alimentar: { name: 'Alimentar a la mula', instruction: '¡ALIMENTA!' },
    abanicar: { name: 'Nube del baño', instruction: '¡ABANICA!' },
    proteger: { name: 'Paraguas heroico', instruction: '¡PROTEGE!' },
    esconder: { name: 'Inspector de sanidad', instruction: '¡ESCÓNDELAS!' },
    esquivar: { name: 'Payaso vengativo', instruction: '¡ESQUIVA!' },
    pilotar: { name: 'Pansin cohete', instruction: '¡PILÓTALO!' },
    trile: { name: 'Trile de váteres', instruction: '¿DÓNDE ESTÁ?' },
    saltar: { name: 'Baguette a la fuga', instruction: '¡SALTA!' },
    desenrollar: { name: 'Papel, por favor', instruction: '¡DESENROLLA!' },
    afeitar: { name: 'Barba de moho', instruction: '¡AFEITA!' },
    desatascar: { name: 'Glu, glu', instruction: '¡DESATASCA!' },
    conectar: { name: 'Fontanería fina', instruction: '¡CONECTA!' },
    ordenar: { name: 'La colada de Pansin', instruction: '¡ORDENA!' },
    repetir: { name: 'Coro de culos', instruction: '¡REPITE!' },
    foto: { name: 'Foto de familia', instruction: '¡FOTO!' },
    cazar: { name: 'Bollos sin gravedad', instruction: '¡CÁZALOS!' },
    bombardeo: { name: 'Lluvia del comandante', instruction: '¡CÁZALOS TODOS!' },
    duelo: { name: 'Duelo a barrazos', instruction: '¡EN GUARDIA!' },
    devolver: { name: 'Ni una', instruction: '¡ALTO AHÍ!' },
    estrujar: { name: 'El abrazo de Eloise', instruction: '¡ESTRUJA!' },
    gancho: { name: 'Pansin gancho', instruction: '¡A POR ÉL!' },
  },
  /** El modo infinito (prototipo). Frases provisionales. */
  infinite: {
    dimension: (lap: number) => (lap === 1 ? 'SIN GRAVEDAD' : `SIN GRAVEDAD, VUELTA ${lap}`),
    where: (lap: number) => `Dimensión ${lap}`,
    entryText: 'Elige una carta gratis.',
    /** La de la primera partida, que llega a media jornada. */
    firstCard: 'TU PRIMERA CARTA',
    prizeTitle: 'JEFE VENCIDO',
    prizeText: (money: string) =>
      `Entre la ceniza hay cartas. Cuestan lo suyo. Tienes ${money} monedas.`,
    noThanks: 'No, gracias',
    swapTitle: '¿CUÁL DEJAS?',
    swapText: (card: string) => `No te caben más. Elige cuál cambias por «${card}».`,
    back: 'Volver',
    free: 'Gratis',
    unclog: '¡DESATASCA!',
    charged: '¡PEDO LISTO!',
    fragment: (count: number) => `¡DESATASCADOR ${count} DE 3!`,
    minionBack: 'El esbirro volverá',
    pressure: '¡Esto se complica!',
    overtime: 'PRÓRROGA\n¡COBRAS MÁS!',
    /** El sello del jefe espacial. Provisionales. */
    force: {
      gained: '¡LA FUERZA ES TUYA!',
      how: 'Cada cinco pedidos, uno se hace solo',
      acts: '¡LA FUERZA!',
    },
    /** La cola, cuando llega el jefe. */
    bossComes: '¡CORRED!',
    prrrf: '¡PRRRF!',
    plop: '¡PLOP!',
    flush: '¡FLUSSSH!',
    overTitle: '¡A LA MIERDA!',
    overQuote: '«Pues huele a casa»',
    overText: (run: { laps: number; bosses: number; served: number; earned: string }) =>
      `Dimensión ${run.laps}\nJefes vencidos: ${run.bosses}\nClientes servidos: ${run.served}\nDinero ganado: ${run.earned}`,
    again: 'Toca para volver a empezar',
    /** El guía de la primera partida. Textos definitivos del autor (2027-01-01). */
    guide: {
      scold:
        '¡Rayos y retruécanos, Pansin! ¿Por qué ingeriste tales agasajos a todas luces adulterados?',
      excuse: 'Yo qué sé... tenían buena pinta. Ese verde radiactivo me hacía ojitos.',
      where: '¿Dónde diantres nos hallamos? Has vuelto a quebrar el tejido de la realidad...',
      squeeze: '¡Por los dioses, desata tu furia gaseosa de nuevo y devuélvenos a nuestro hogar!',
      misfire: '¿Un gatillazo?',
      tooPretty: 'Es que eres tan bonita...',
      isOpen: '¿Está abierto?',
      halt: '¡QUIETO AHÍ, MOZALBETE!',
      chorizo: '¿Eso lleva CHORIZO?',
      goGet: '¡YIHAAA! Eso es. ¡VAMOS, CÓGELO!',
      loaded: '¡YAAHOW! Ese iba cargado. Con dos más como ese os puedo llevar a casa.',
      trustMe: 'Confiad en mí, no os queda otra. ¡JE!',
      name: 'Por cierto, me llamo Ventosín. Seré vuestro pedo guía en esta aventura.',
      turned: 'Vaya, chaval, parece que lo has hecho tan mal que se ha convertido en mierda.',
      ifFive: 'Y si entran cinco...',
      overflow: '...rebosa. Y os vais a la mierda. Literalmente.',
      plunger:
        '¡ALBRICIAS! ¡Un desatascador cósmico! Hay tres repartidos por aquí. Y tienen dueño, chaval.',
      getThree: 'Consigue los tres y verás qué pasa.',
      useIt: '¿Mucha mierda? Úsalo. Toca el váter.',
      clean: 'Bien limpito. Pero has perdido uno. Te sugiero que te quedes y encuentres otro.',
      // Provisionales, hasta que el autor dé las suyas.
      cards: 'No se te da mal, chaval. Te has ganado una carta.',
      pickOne: 'Elige una. Actúa ella sola y se queda contigo todo el viaje.',
      ready: '¡Estoy a punto! Si te agobias, mantén pulsado y nos vamos.',
    },
    /** Lo que hace la nube al oler el primer bocata, y el que se harta cuando lo va a explicar. */
    smells: { what: '¿?', sniff: '¡SNIF!' },
    fedUp: '¡ME HE HARTADO!',
    paths: { calma: 'CALMA', dinero: 'DINERO', chapuza: 'CHAPUZA' },
    cards: {
      mano: {
        name: 'Mano sin lavar',
        text: 'Cada vez que sirves a alguien, algo consuela al más desesperado. No preguntes dónde ha estado.',
      },
      buche: {
        name: 'Al buche',
        text: 'Cuando alguien se pone rojo, algo se lo traga. Lo escupe a los 5 segundos, babeado e igual de harto.',
      },
      salpicadura: {
        name: 'Salpicadura',
        text: 'Cuando alguien cae al váter, salpica. Durante 5 segundos nadie se atreve ni a respirar.',
      },
      estornudo: {
        name: 'Estornudo de oro',
        text: 'Si sirves a alguien que está rojo, estornuda el doble de monedas.',
      },
      ojo: {
        name: 'Ojo al platillo',
        text: 'Cada cliente nuevo deja propina nada más llegar. Alguien lo está mirando.',
      },
      fontanero: {
        name: 'Fontanero en negro',
        text: (price: string) =>
          `Cuando juntas ${price} monedas, se las cobra y saca un zurullo del váter. Sin factura.`,
      },
      calcetin: {
        name: 'Calcetín en la cabeza',
        text: 'El primer fallo de cada pedido no cuenta. El cliente no lo ha visto. Lo ha olido.',
      },
      arte: {
        name: 'Arte moderno',
        text: 'Cada vez que fallas, alguien te compra el desastre por unas monedas.',
      },
      llevar: {
        name: 'Para llevar',
        text: 'El primer fallo de cada pedido se lo come el más desesperado. Paga la mitad y se va.',
      },
    },
    /** Lo que se grita cuando actúan. */
    fx: {
      gulp: '¡GLUP!',
      spit: '¡PTUÉ!',
      sneeze: '¡ACHÍS!',
      splash: '¡PLOOOF!',
      art: '¡ARTE!',
      butt: '¡CULAZO!',
      yum: '¡ÑAM!',
      plumber: (price: string) => `-${price}`,
    },
  },
  /** El duelo a barrazos, del jefe espacial. Frases provisionales. */
  duelo: {
    /** Cómo se llama el jefe. Provisional, del autor. */
    name: 'EL SEÑOR OSCURO DE LA WEED',
    title: '¡DUELO A BARRAZOS!',
    hint: 'Pon tu láser donde brilla la línea',
    stolen: '¡TE LO QUITA!',
    takeBack: '¡Tócalo para recuperarlo!',
    mash: '¡MACHACA!',
    beaten: '¡HECHO CENIZA!',
    lost: 'TE HA HECHO PAN RALLADO',
    shouts: ['¡TOMA!', '¡CRUJIENTE!', '¡PAN!', '¡ZAS!'],
  },
  /** «¡Devuélvelos!», el de los esbirros del espacio. Frases provisionales. */
  devolver: {
    order: '¡DEVUÉLVELOS!',
    sign: ['NO', 'PASARÁS'] as const,
    sack: 'HARINA',
    lesson: ['¡DALE UN SARTENAZO!', 'Y se lo devuelves'] as const,
    hint: 'Devuélveles los que vienen hacia ti',
    lost: 'TE HAN TOSTADO',
    shouts: {
      hit: ['¡CLONC!', '¡DEVUELTO!', '¡TOMA!', '¡COLADOR!'],
      friend: ['¡QUE SOY YO!', '¡AY!', '¡GARCÍA!'],
      /** Uno por nivel. */
      halt: ['¡DE AQUÍ NO PASAS!', '¡NI UN PASO MÁS!', '¡A FORMAR! ¡CERRADLE EL PASO!'],
      retreat: ['¡RETIRADA!'],
      door: ['¡CLONC!'],
    },
    tally: (shots: number, hits: number) =>
      hits === 0
        ? `${shots} disparos. Ni una.`
        : `${shots} disparos. ${hits === 1 ? 'Uno' : 'Dos'}, de chiripa.`,
  },
  /** «Pansin gancho», el del bocata de chorizo. Lo que va por bocata, del primero al tercero. Provisionales. */
  gancho: {
    orders: { 1: '¡BAJA SIN TOCAR NADA!', 2: '¡FRENA A TIEMPO!', 3: '¡CUIDADO CON LAS PALOMAS!' },
    hints: {
      1: 'Mantén pulsado para bajar. Muévete a los lados',
      2: 'Suelta para frenar, y pasa cuando se apaguen',
      3: 'Se cruzan. Déjalas pasar',
    },
    shouts: {
      bump: '¡CLONC!',
      burn: '¡QUE QUEMA!',
      pigeon: '¡CURRUCÚ!',
      bite: '¡ÑAM!',
      robbed: '¿¡Y MI BOCATA!?',
    },
    full: { 1: '¡QUÉ RICO!', 2: '¡MÁS!', 3: '¡QUE REVIENTO!' },
    lost: { time: 'SE HA DESPERTADO LA MONJA', alarm: '¡ALARMA!' },
  },
  /** «¡Estruja!», el abrazo de Eloise. */
  estrujar: {
    hold: 'MANTÉN PULSADO',
    release: '¡SUELTA!',
    farts: ['¡PFFF!', '¡PRRRT!', '¡PRRROOOF!'],
    weak: 'Más fuerte...',
    burst: '¡QUE ME PARTES!',
    squeeze: '¡ESTRUJA!',
    again: '¡OTRA VEZ!',
    clonk: '¡CLONC!',
    zas: '¡ZAS!',
    bell: '¡TILÍN!',
    ay: '«Ay...»',
  },
  /** Onomatopeyas de "¡Cobra!". */
  cobrar: { achoo: '¡ACHÍS!' },
};
