# ¡Decora! (`decorar`)

Con la manga pastelera se sigue de una pasada un trazo curvo sobre un pastel con cara. La crema aparece por
donde pasas; al terminar cae la guinda (y en la tarta se encienden las velas). La cara se ríe mientras la
decoras, se enfada con cada pegote y, si se acaba el tiempo, se le escurre la crema.

**Para jugarlo:** `npm run dev` y abre `?microgame=decorar&difficulty=1&product=tarta&variant=1`.

## Controles

Solo puntero (ratón o dedo). No usa el botón de acción. Manda el primer dedo que toca.

| Acción | Efecto |
|---|---|
| Pulsar en la punta (el aro que late, a 60 px o menos) y arrastrar | Decora. |
| Salirse del trazo | Un pegote; no avanza hasta volver a la punta. |
| Soltar | Se retoma después desde donde se quedó. |
| Dedo quieto o temblando (menos de 6 px) | No avanza, aunque el pastel se mueva. |

- Se gana al cubrir el 95 % del trazo. **Solo se pierde por tiempo.**
- Solo se avanza en los 40 px siguientes a la punta: no se puede atajar entre curvas.
- Un arrastre cancelado por el sistema conserva la crema y no deja pegotes.
- **Puntos:** 100, menos hasta 20 por desviación y 10 por pegote; como mínimo 40.

## Productos

El producto cambia el aspecto y el largo del trazo.

| `product` | Pastel | Trazo |
|---|---|---|
| `magdalena` | Bizcocho en cápsula azul | Zigzag corto, sobre el bizcocho |
| `tarta` | Dos pisos y cuatro velas | Guirnalda larga, cruzando de un piso al otro |
| `torre_profiteroles` | Cuatro profiteroles apilados, como en Equilibrar | Hilo que baja en zigzag, cada vez más ancho |

## Variantes

| `variant` | Diferencia |
|---|---|
| 0 | El pastel está quieto. |
| 1 | Se mece sobre su base como un flan, con el trazo encima (un vaivén cada 1,4 s). |

El sentido del trazo y el momento del vaivén se sortean con `ctx.rng`.

## Dificultades

| Dificultad | Duración | Margen a cada lado | Magdalena | Tarta | Torre | Vaivén (variante 1) |
|---|---|---|---|---|---|---|
| 1 | 4 s | 46 px | 2 ondas, 520 px | 3 ondas, 900 px | 3 pasadas | ±4° |
| 2 | 3,4 s | 40 px | 3 ondas, 700 px | 4 ondas, 1060 px | 4 pasadas | ±6° |
| 3 | 2,8 s | 34 px | 3 ondas, 700 px | 4 ondas, 1060 px | 4 pasadas | ±8° |

Si al subir `speed` el trazo exigiera más de 500 px por segundo (descontando 0,5 s de reacción), pierde
ondas y, si hace falta, ancho. En hora punta se dibuja al 90 %.

## Archivos y assets

- `logic.ts`: reglas y geometría del trazo, sin Phaser. Tests en `logic.test.ts`.
- `view.ts`: dibujo. `index.ts`: contrato y bot.
- `assets/`: `magdalena_base.webp`, `tarta_ancha.webp`, `manga.webp`, `decorar_plato.webp`,
  `decorar_vela.webp` y `decorar_llama.webp`, al doble de su tamaño en el juego.
  Siguen por código la cara, la guía, el aro, los goterones, los destellos
  y el goteo.
- Suenan la crema, según avanza la mano, y cada pegote. Pendientes: la guinda y el remate.

Si se cambia una imagen, hay que revisar en `view.ts` su altura (`PASTRIES`), la punta de la manga
(`BAG`) y la cara (`FACES`), y en `logic.ts` la posición del trazo (`TRACES`).

El vaivén de la imagen es una cizalla hecha con dos contenedores girados (`leanPastry`), porque Phaser no
inclina imágenes.
