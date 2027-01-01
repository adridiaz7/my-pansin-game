# ¡En guardia! (duelo a barrazos)

El juego del jefe de la dimensión espacial (modo infinito, prototipo): su porro láser contra tu barra de pan. El
diseño está en `docs/JEFES_INFINITO.md`.

**Para jugarlo:** `?microgame=duelo&difficulty=1`, 2 o 3. Dentro de la partida, `?infinito=jefe`.

| Momento | Qué hay que hacer |
|---|---|
| Cortes | Llevar la barra a la línea que brilla antes de que baje. Nunca apunta a donde ya está. |
| Te la quita | Tocar la barra que flota, antes de 3,4 s. Después, los cortes vienen de dos en dos. |
| Choque | Machacar para empujar. |

Fallar quita una de las cinco vidas, y la barra se acorta. Parar le consume el porro; con diez, llega el choque.

| `variant` | Diferencia |
|---|---|
| 0 | Te quita la barra tras 4 y 7 cortes parados. |
| 1 | Tras 2 y 6. |

| Dificultad | Aviso | Entre dos seguidos | Fintas | Empuje en el choque |
|---|---|---|---|---|
| 1 | 1,25 s | 0,62 s | no | 0,12/s |
| 2 | 1,05 s | 0,54 s | 15 % | 0,15/s |
| 3 | 0,85 s | 0,45 s | 35 % | 0,18/s |

No se acelera más de ×1,25.

**Por dentro**

- `logic.ts`: las reglas, en medidas de la escena (1280×720).
- `stance.ts`: las poses del jefe y dónde queda su sable en cada una.
- `film.ts`: el movimiento entre golpe y golpe. Mira las reglas y no decide nada.
- `paint.ts`: la pintura, en un lienzo 2D. Phaser no permite deshacer un dibujo en ceniza.
- `view.ts`: pone ese lienzo en pantalla, entero y centrado en la zona.

**Sonidos:** `sable.*`, sintéticos y provisionales, `corte` y `portazo`. **Assets:** los de `assets/`, hechos en Gemini;
sus fichas son `tools/objetos/infinito_*.mjs` y `tools/fondos/infinito_nave.mjs`.
