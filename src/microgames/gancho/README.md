# Pansin gancho (el bocata de chorizo)

El microjuego del **bocata** en el modo infinito. Como la máquina del gancho, pero el gancho es Pansin: baja colgado del
techo, sin tocar nada, hasta el bocata de una monja dormida. Se lo come, suelta un pedo y Ventosín lo inhala: por eso el
bocata lo carga. Las decisiones están en `docs/DECISIONES.md`, y el boceto, en `bocetos/gancho.html`.

**Para jugarlo:** `?microgame=gancho&difficulty=1`, 2 o 3.

| Acción | Efecto |
|---|---|
| Mover el dedo o el ratón | Mueve la polea, y Pansin va detrás sin balancearse. |
| Mantener pulsado | Baja. |
| Soltar | Frena casi en el sitio. |
| Chocar | Una luz de la alarma; retrocede un poco y se queda quieto. A la tercera, se pierde. |

| Dificultad | Bocata | Regla nueva |
|---|---|---|
| 1 | El primero | Baldas: hay que colocarse sobre el hueco. |
| 2 | El segundo | Láseres: parpadean antes de encenderse. |
| 3 | El tercero | Palomas que se cruzan. |

Cada uno conserva las reglas anteriores. En la partida, la dificultad la pone **el bocata que toca**, no el azar; entre
dimensiones solo sube la velocidad, hasta ×1,3.

| `variant` | Diferencia |
|---|---|
| 0 | El camino tal cual. |
| 1 | En espejo. |

Los láseres y las palomas empiezan cada vez en un punto distinto.

**Por dentro**

- `logic.ts`: las reglas, en medidas de la escena (1084×512, con 1560 de fondo).
- `bot.ts`: cómo juega el bot. Lo usan los tests de la lógica y el de contrato.
- `film.ts`: la cámara, los gritos, el polvo y el final. No decide nada.
- `paint.ts`: la pintura, en un lienzo 2D (`sceneCanvas.ts`).

**Sonidos:** provisionales, todos de otros microjuegos. **Assets:** la monja, Ventosín (`tools/objetos/gancho_ventosin_*`) y
la tienda, a otro tamaño; el Pansin verde es el de la intro. La monja sale de
`node tools/comic.mjs monja <carpeta> --aumento=1.7`. Lo demás es de otros microjuegos.
