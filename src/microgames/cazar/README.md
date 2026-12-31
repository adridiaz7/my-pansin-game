# ¡Cázalos! (bollos sin gravedad)

El microjuego de los **esbirros** en la dimensión sin gravedad (modo infinito, prototipo). Los bollos flotan y
rebotan: hay que cazarlos todos antes de que se acabe el tiempo.

**Para jugarlo:** `?microgame=cazar&difficulty=1`, 2 o 3.

| Acción | Efecto |
|---|---|
| Tocar un bollo | Lo caza. |
| Tocar un váter | Suelta uno de los cazados y aparta lo que haya cerca. |
| Tocar el vacío | Empuja hacia fuera lo que haya cerca. |

| `variant` | Diferencia |
|---|---|
| 0 | Van rectos y rebotan. |
| 1 | Trazan curvas. |

| Dificultad | Bollos | Váteres | Velocidad | Además |
|---|---|---|---|---|
| 1 | 4 | 0 | 70 px/s | |
| 2 | 5 | 2 | 100 px/s | |
| 3 | 6 | 3 | 125 px/s | Uno cambia de rumbo de golpe cada 1,1 s |

**Sonidos:** `coger`, `aire` y `error`. **Assets:** ninguno, todo por código.

`game.ts` monta la partida, y lo comparte con `bombardeo`, el del miniboss.
