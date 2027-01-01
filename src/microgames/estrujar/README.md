# ¡Estruja! (el abrazo de Eloise)

Lo primero que se juega en el modo infinito, solo en la primera partida. Es **parte de la historia**: sigue a la intro, a
pantalla completa y con planos. Eloise le aprieta la barriga a Pansin para que los devuelva a casa de otro pedo, y no
funciona: solo se escapa una nube que, más tarde, resultará ser Ventosín. Enseña, sin decirlo, a mantener pulsado, que es
como se suelta luego el pedo dimensional. El boceto está en `bocetos/abrazo.html`.

**Para jugarlo:** `?microgame=estrujar`, o `?infinito=1` para verlo en su sitio.

| Acción | Efecto |
|---|---|
| Mantener pulsado | Aprieta; el indicador rodea la barriga. |
| Soltar en lo verde | Vale. Hacen falta tres, y cada uno tiene su reacción; el tercero, el final entero. |
| Soltar antes | «Más fuerte...»: no cuenta ni quita nada. |
| Pasarse | «¡Que me partes!»: hay que levantar el dedo y volver a empezar. |

| `variant` | Diferencia |
|---|---|
| 0 | Aprieta siempre igual. |
| 1 | Empieza despacio y acaba de golpe. |

| Dificultad | Lo que tarda en apretar del todo |
|---|---|
| 1 | 1,5 s |
| 2 | 1,2 s |
| 3 | 0,95 s |

En el modo infinito no se puede perder: si se acaba el tiempo, la escena lo vuelve a abrir. No se acelera.

**Por dentro**

- `logic.ts`: las reglas y qué plano toca.
- `film.ts`: el gas, los gritos, el botón que salta y los temblores. No decide nada.
- `paint.ts`: la pintura de todos los planos, en un lienzo 2D. La usa también `ui/infinite/QuarrelView.ts`, con la bronca de
  antes y el gatillazo de después: por eso no se nota dónde se empieza a jugar.
- `mouths.ts` y `talking.ts`: las bocas de quien habla. El labio de abajo se aparta y la barbilla se encoge, sin más dibujos;
  siguen el volumen de su voz.
- De cerca hay dos dibujos calcados, flojo y apretando: se funden y se deforman como uno solo.

**Sonidos:** de otros sitios del juego. **Assets:** en `assets/`, de Gemini (prompts en `docs/PROMPTS_MODO_INFINITO.md` §5 y
§6), con sus fichas en `tools/objetos/abrazo_*` y `tools/fondos/abrazo_*`.
