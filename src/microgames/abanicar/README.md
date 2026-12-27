# Nube del baño (`abanicar`)

Imprevisto (GDD §6.7), desde el día 3: del baño sale una nube marrón que avanza hacia los pasteles. El
aprendiz la abanica con un calzoncillo hasta echarla por la ventana, donde un vecino cotilla se la traga.
Al primer golpe la nube se parte en nubecitas.

**Para jugarlo:** `npm run dev` y abre `?microgame=abanicar&difficulty=1&variant=1`. También admite `speed`,
`seed` y `rush=1`.

## Controles

| Acción | Efecto |
|---|---|
| Arrastrar atravesando una nube (40 px o más) | Sale disparada en la dirección del barrido. |
| Tocar o dejar el dedo quieto | Nada. |
| Frotar o dar círculos | El calzoncillo se hace un gurruño y no hace aire hasta que se para. |
| Barrer sin tocar ninguna nube | El calzoncillo se enreda 0,6 s y no hace aire. |

No usa el botón de acción. Solo cuenta el primer dedo.

## Reglas

- La zona de golpe abarca 46 px alrededor de la nube: el dedo tapa.
- Un empujón por cada vez que se entra en la nube, y como mucho uno cada 250 ms por nube.
- **Frotar** es girar más de 315 grados en medio segundo (dos cambios de sentido seguidos o un círculo).
  Preparar un barrido bajando y subiendo son 180 grados y no penaliza.
- **Barrer al aire** se castiga al levantar el dedo, y solo si hay nubes: sin esto, barrer por columnas sin
  mirar ganaba siempre.
- La pared de arriba solo tiene el hueco de la ventana; contra las paredes la nube rebota.
- **Acierto:** todas fuera. **Fallo:** una toca los pasteles (en el acto) o se acaba el tiempo.
- **Puntos:** de 50 a 100 según el tiempo que sobre.
- El baño sale a la izquierda o a la derecha según `ctx.rng`.

## Variantes

| `variant` | Qué pasa |
|---|---|
| 0 | Una nube que se parte. |
| 1 | Al 40 % del tiempo (o antes, si ya no queda ninguna) el baño suelta otra nubecita. La puerta tiembla y sale una admiración medio segundo antes. |

## Dificultades

| Dificultad | Duración | Trozos | Ventana (de 928 px) | Llega a los pasteles sin tocarla |
|---|---|---|---|---|
| 1 | 6 s | 2 | 420 px | 5 s |
| 2 | 6 s | 3 | 350 px | 4,5 s |
| 3 | 5,4 s | 3 | 290 px | 4 s |

## Sonidos

`aire` (barrido), `plop` (se parte), `listo` (sale una), `banoPansin` (segunda bocanada), `estornudo`
(acierto) y `chof` (pasteles perdidos).

## Assets

Imágenes propias en `assets/`, que salen de las fichas `tools/objetos/abanicar_*.mjs` con
`node tools/comic.mjs --objeto=<nombre> src/microgames/abanicar/assets`.

La nube en sus cuatro gestos, el calzoncillo, los pasteles, el vecino y la puerta. La pared es la de `wall.ts`; la ventana y el viento van por código.
