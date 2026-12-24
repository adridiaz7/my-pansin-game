# ¡Alimenta! (`alimentar`)

Imprevisto: con un tirachinas se cuelan croissants en la boca de una mula, que se abre y se cierra. Hay que
meter 2. Con quemados, si traga uno lo escupe a la cara del jugador y se queda con asco.

**Para jugarlo:** `npm run dev` y abre `?microgame=alimentar&difficulty=1&variant=1`.

## Controles

Solo puntero (ratón o dedo). No usa el botón de acción. Manda el primer dedo que toca.

| Acción | Efecto |
|---|---|
| Pulsar en cualquier punto y arrastrar hacia atrás | Estira la goma (relativo: el dedo no tapa el croissant). Aparece una guía de puntos. |
| Soltar | Sale en dirección contraria. Con menos de 25 px de arrastre no dispara; el máximo son 120 px. |

Solo vuela un croissant a la vez: el siguiente aparece 0,15 s después de que el anterior llegue.

- **Acierto:** meter 2 antes de que acabe el tiempo.
- **Fallo:** solo por tiempo. Un tiro que llegaría tarde no cuenta.
- **Puntos:** 100, menos 15 por cada tiro fallado, con un mínimo de 40. Tirar un quemado fuera, o tocarlo para que caiga al suelo, no es fallo.

## Variantes

| `variant` | Diferencia |
|---|---|
| 0 | Todos los croissants son buenos. |
| 1 | El segundo siempre está quemado y después salen algunos más (nunca dos seguidos). Si traga uno: un acierto menos, escupitajo y 0,8 s sin abrir la boca. |

## Dificultades

| Dificultad | Duración | Boca (alto) | Ciclo / abierta | Guía de puntos | Cabeza |
|---|---|---|---|---|---|
| 1 | 7 s | 100 px | 1,4 s / 85 % | 60 % del vuelo | Quieta |
| 2 | 7 s | 84 px | 1,3 s / 55 % | 40 % | Quieta |
| 3 | 6,3 s | 76 px | 1,2 s / 48 % | 25 % | Sube y baja 30 px |

Disparando al azar hacia delante (test `disparar al azar casi nunca gana`, 1000 partidas por caso) se gana
alrededor del 10 % en la dificultad 1 sin quemados y menos del 3 % en la 2 y la 3.

Con apagón la luz se queda fija en el centro (`BLACKOUT.fixed`), porque el dedo se aleja de la boca.

## Sonidos

`saltar` (disparo), `plop` (dentro), `error` (dientes o cabezazo), `chof` (suelo), `estornudo` (escupitajo) y
`listo` (ganar).

## Assets

En `assets/`: las cuatro caras de la mula, los croissants y la horquilla, sacados de `ref/objetos/` con las fichas
de `tools/objetos/`. La goma, la valla, el humo y el escupitajo se dibujan por código.

## Archivos

- `logic.ts`: reglas y parábola (fórmula exacta, sin pasos de física). Tests en `logic.test.ts`.
- `view.ts`: dibujo. `index.ts`: contrato y bot.
