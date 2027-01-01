# ¡Devuélvelos! (la tropa del espacio)

El microjuego de los **esbirros** de la dimensión espacial (modo infinito, prototipo). Se parapetan tras unos sacos de harina y
disparan sin parar, pero no aciertan: solo unos pocos tiros vienen hacia el jugador, que los devuelve de un sartenazo.
El diseño está en `docs/INFINITO.md`, y el boceto, en `bocetos/tropa.html`.

**Para jugarlo:** `?microgame=devolver&difficulty=1`, 2 o 3.

| Acción | Efecto |
|---|---|
| Tocar un tiro con círculo | Vuelve a quien lo disparó, que se queda mareado. |
| Dejarlo llegar | Quita una de las tres vidas. |
| Tocar cualquier otra cosa | Nada: los demás tiros son decorado. |

Al ganar huyen, se va la luz y se ve la sombra del jefe, siempre grande.

| `variant` | Diferencia |
|---|---|
| 0 | El primer tiro se queda quieto hasta que se le da, o cinco segundos. Es la lección. |
| 1 | Sin lección. |

En la partida, la lección solo sale con el primer esbirro de la primera dimensión.

| Dificultad | Quién | Devolver | Tarda en llegar | Además |
|---|---|---|---|---|
| 1 | El recluta | 4 | 1,55 s | |
| 2 | La pareja | 6 | 1,3 s | |
| 3 | El sargento y dos más | 8 | 1,1 s | De dos en dos, y algunos se desvían solos |

No se acelera más de ×1,25.

**Por dentro**

- `logic.ts`: las reglas y los tiros que cuentan, en medidas de la escena (1084×512).
- `film.ts`: los que fallan, las quemaduras, los gritos y la huida. No decide nada.
- `paint.ts`: la pintura, en un lienzo 2D (`sceneCanvas.ts`, compartido con el duelo).

**Sonidos:** `tropa.*`, por capas, `aire`, `plaf` y `duelo.respira`. **Assets:** el soldado, de Gemini, con su ficha en
`tools/objetos/infinito_soldado.mjs`; lo demás es del duelo y de la tienda. La sartén, el bigote y los sacos, por código.
