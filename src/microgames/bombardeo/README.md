# ¡Cázalos todos! (lluvia del comandante)

El minijuego del **miniboss** de la dimensión sin gravedad (modo infinito, prototipo). Las reglas, los controles, las
variantes, los sonidos y el dibujo son los de `../cazar`: los esbirros entrenan para esto. Aquí los bollos no están
desde el principio: los lanza él durante el primer 60 % del tiempo.

- **Lanza** con un puño y con el otro, por turnos. Levanta antes el que va a usar.
- **Golpea** el mostrador con los dos y todo lo que flota sale despedido. También avisa.
- **Recibe:** cada bollo cazado le da en la cara y le agrieta el casco, que hace de barra de vida. Si se toca un váter,
  se ríe y se recompone un poco.

El microjuego no dibuja fuera de su zona: cuenta cómo va la pelea con el evento `COMMANDER_FIGHT` (`events.ts`), y los
puños y la cara los mueve `ui/infinite/CommanderView.ts`.

**Para jugarlo:** `?microgame=bombardeo&difficulty=1`, 2 o 3.

| Dificultad | Bollos | Váteres | Golpes | Velocidad | Además |
|---|---|---|---|---|---|
| 1 | 11 | 4 | 2 | 90 px/s | |
| 2 | 13 | 5 | 3 | 105 px/s | |
| 3 | 15 | 6 | 4 | 120 px/s | Uno cambia de rumbo de golpe cada 1,6 s |

Dura 18 s y no se acelera más de ×1,25. **Assets:** ninguno.
