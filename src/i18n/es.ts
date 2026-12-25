/** Textos visibles del juego (ESPECIFICACIONES §9). */
export const es = {
  loading: 'Cargando…',
  rotateDevice: 'Gira el dispositivo para jugar',
  actionButton: '¡YA!',
  microgameSuccess: '¡BIEN!',
  microgameFailure: '¡PUAJ!',
  /** El día: presentación, avisos y evaluación. */
  day: {
    title: (day: number) => `Día ${day}`,
    goal: (goal: number) => `Gana ${goal} monedas antes de cerrar.`,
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
    dwarfs: '¿Y ESE SEÑOR\nTAN ALTO?',
    clue: '¡SE LES HA CAÍDO\nUNA PISTA!',
    robbed: (coins: number) => `¡ERAN ELLOS!\n¡TE ROBAN ${coins}!`,
    dwarfsAway: '¡ERAN ELLOS!',
    blackout: '¡SE FUE LA LUZ!\n¡Y YO AQUÍ!',
    rushTips: 'PROPINAS x2',
    tip: (amount: number) => `propina +${amount}`,
    passed: 'Superado',
    failed: 'Suspendido',
    earned: (earned: number, goal: number) => `Ganado: ${earned} de ${goal}`,
    served: (served: number, perfect: number, lost: number) =>
      `Servidos: ${served} (perfectos: ${perfect}) · Perdidos: ${lost}`,
    ransom: (pot: number, price: number) => `Rescate: ${pot} de ${price}`,
    clueFound: 'pista: rebajado',
    stolen: (coins: number) => `robado: ${coins}`,
    streak: (count: number) => `RACHA x${count}`,
    streakBroken: '¡A LA MIERDA!',
    streakSummary: (best: number, earned: number) => `Mejor racha: ${best} (+${earned} monedas)`,
    repeat: 'Repetir el día',
    next: 'Siguiente día',
    toEnding: 'Pagar el rescate',
    copy: 'Copiar resumen',
    copied: 'Copiado',
    closeBox: 'Cerrar',
    /** Lo que dice Pansín al abrir cada día. Provisionales, salvo la primera. */
    openings: [
      'Yo estaré en el baño. No preguntes.',
      'Anoche cené lentejas. Si algo tiembla, soy yo.',
      'Queda poco papel. Estate atento a mis gritos.',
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
        text: 'Me la devuelven por partes. De momento, el sombrero.',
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
  /** La partida guardada: el panel del principio y sus avisos. Frases provisionales. */
  save: {
    title: 'Pansín',
    saved: 'Tienes una partida a medias.',
    finished: 'La semana ya ha terminado.',
    continue: (day: number) => `Continuar (día ${day})`,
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
    /** `quirk`: lo que se lee cuando sale su manía y se pierde un trozo. */
    cast: {
      alcalde: {
        name: 'EL ALCALDE',
        summary: 'Alcalde',
        rules: 'Cada acierto pone un trozo de su estatua. Él se la va comiendo, y si fallas, más.',
        enter: 'Joven, vengo a por mi estatua. Tamaño natural. Bueno, más grande.',
        won: 'Soy yo. Qué guapo. Póngala en la plaza, si llega.',
        lost: 'Me ha sabido a poco. Como su servicio.',
        quirk: '¡ÑAM!',
        completed: '¡ESTATUA LISTA!',
      },
      bohemio: {
        name: 'EL BOHEMIO',
        summary: 'Bohemio',
        rules:
          'Cada acierto llena su cubo de pollo. Sus carcajadas tiran trozos, y si fallas, más.',
        enter: 'Ya sé que esto es una panadería. ¿Y mi cubo de pollo frito?',
        won: '¡JAJAJA! ¡Qué cubo! Me lo llevo puesto.',
        lost: '¡JAJAJA! ¡Si no hay ni un muslo!',
        quirk: '¡JAJAJA!',
        completed: '¡CUBO LLENO!',
      },
      escritor: {
        name: 'EL ESCRITOR',
        summary: 'Escritor',
        rules:
          'Cada acierto rellena su bellota. Lo que él escribe te quita trozos, y si fallas, más.',
        enter: 'Una bellota rellena. ¿Y eso cómo te hace sentir?',
        won: 'Final feliz. Qué poco creíble.',
        lost: 'Lo sabía. Lo escribí en el capítulo uno.',
        quirk: '¡PLOT TWIST!',
        completed: '¡BELLOTA LISTA!',
      },
      gigante: {
        name: 'EL GIGANTE VERDE',
        summary: 'Gigante',
        rules:
          'Cada acierto añade algo a su partida. Sus palomas te quitan trozos, y si fallas, más.',
        enter: 'Un manual. Y un dado de veinte caras. Ya. Ella tiene paciencia; yo no.',
        won: 'Tirada perfecta. Te dejo vivir.',
        lost: 'Pifia. Que alguien me sujete la paloma.',
        quirk: '¡PALOMA VA!',
        completed: '¡A JUGAR!',
      },
      pirata: {
        name: 'EL PIRATA',
        summary: 'Pirata',
        rules: 'Cada acierto avanza su pedido. Su tos lo deshace, y si fallas, más.',
        enter: 'Un canuto. Grande. Y chocolate. O no. Qué más da.',
        won: 'Está bien. Supongo.',
        lost: 'Como todo en esta vida.',
        quirk: '¡COF, COF!',
        completed: '¡PEDIDO LISTO!',
      },
      informatico: {
        name: 'EL INFORMÁTICO',
        summary: 'Informático',
        rules:
          'Cada acierto añade algo a su ramen. Sus ventanas te quitan trozos, y si fallas, más.',
        enter: '¡Un ramen gigante! Con doble de todo. Es para uno.',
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
        enter: 'Zzz… quiero uno de esos… con patas… zzz…',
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
      /** Lo que dice el pollo entero. */
      chicken: {
        start: '¡YO AL CUBO NO!',
        slips: ['¡NI HABLAR!', '¡SOY UN ARTISTA!'],
        pinned: '…vale.',
        fled: '¡AHÍ OS QUEDÁIS!',
      },
    },
    /** El juego de src/bossgames/gigante. */
    gigante: {
      rules: '',
    },
    /** El juego de src/bossgames/informatico. */
    informatico: {
      rules: '',
    },
    /** El juego de src/bossgames/dormilon. */
    dormilon: {
      rules: '',
    },
    start: 'Toca para empezar',
    timeUp: '¡SE ACABÓ!',
    summary: (name: string, pieces: number, total: number, coins: number) =>
      `${name}: ${pieces} de ${total} trozos (+${coins} monedas)`,
  },
  /** La historia del principio: el guion aprobado, al pie de la letra (PLAN, hito 1B). */
  story: {
    tap: 'Toca',
    skip: 'SALTAR',
    busy: '…Ocupado.',
    kidnapped: '¡Han secuestrado a mi amada!',
    dwarfs: 'Fue anoche. Vinieron tres enanos cabezones.',
    heard: 'Lo oí todo, pero me estaba cagando vivo.',
    ransom: 'Quieren una pasta. En siete días.',
    sevenDays: 'Joder, siete días… y yo sin poder salir del váter.',
    offer: '¡Eh, tú! ¿Te gustaría trabajar aquí?',
    no: 'No, la verdad',
    notAtAll: 'Para nada',
    toWork: 'Me la suda, a currar.',
    hint: '¡Toca el bocadillo, coño!',
    reputation: 'Ese rollo es tu reputación. Si la cagas, se gasta. Y sin papel, cerramos.',
    /** Si cambian el objetivo o la duración (`DAY`), cambia la frase: un test lo recuerda. */
    goal: 'Doscientas monedas al día. Y a los tres minutos, cierro.',
    streak:
      '¿Ya las tienes? Pues no pares: cada pedido sin cagarla paga más. Si fallas, a tomar por culo la racha.',
    run: 'Pues ya sabes. ¡ME CAGO!',
    /** Los sonidos, escritos mientras no haya audio. */
    sounds: {
      steps: 'TAP, TAP, TAP',
      bell: '¡TILÍN!',
      cramp: 'GRRRUIC',
      fart: 'PRRRT',
      waterfall: 'CHOF CHOF',
      plop: '¡PLOF!',
      slam: '¡PLAM!',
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
    pilotar: { name: 'Pansín cohete', instruction: '¡PILÓTALO!' },
    trile: { name: 'Trile de váteres', instruction: '¿DÓNDE ESTÁ?' },
    saltar: { name: 'Baguette a la fuga', instruction: '¡SALTA!' },
  },
  /** Onomatopeyas de "¡Cobra!". */
  cobrar: { achoo: '¡ACHÍS!' },
};
