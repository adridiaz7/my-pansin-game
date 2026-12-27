# ¡Cobra! (`cobrar`)

Imprevisto (GDD §6.7). Un cliente paga con un billete de 500 y hay que juntar en su mano la cifra exacta,
arrastrando monedas. El ticket enseña lo que hay y lo que tiene que haber (`0 / 11`), y se gana en cuanto
coinciden. Las monedas tienen cara y chillan al levantarlas.

**Para jugarlo:** `npm run dev` y abre `?microgame=cobrar&difficulty=1&variant=0`.

## Controles

| Acción | Efecto |
|---|---|
| Arrastrar una moneda hasta la mano (variante 0) | Suma. |
| Arrastrar una moneda fuera de la mano (variante 1) | Resta. |
| Soltarla donde no cuenta, o tocar sin arrastrar | Vuelve a su sitio. |

Solo puntero; no usa el botón de acción. Manda el primer dedo. Hasta que se coge la primera moneda, un dedo
fantasma enseña el gesto con una moneda sin cifra: no dice cuál hay que coger.

**Pasarse** (o quitar de más) hace estornudar a la mano: todo vuelve a como estaba al principio y durante 0,6 s
no se puede coger nada ("¡ACHÍS!"). No es un fallo, solo cuesta tiempo.

## Variantes

| `variant` | Qué pasa |
|---|---|
| 0 | La mano está vacía. Tres montones (1, 2 y 5) que no se acaban. |
| 1 | "Se te ha ido la mano": tiene monedas de más y hay que sacarlas. Solo desde la dificultad 2: en la 1 se juega la 0. |

## Dificultades

| Dificultad | Duración | V0: cifra | V1: monedas / sobran | La mano | Botón trampa |
|---|---|---|---|---|---|
| 1 | 7,5 s | 6 a 9 | — | quieta | no |
| 2 | 6,4 s | 8, 9, 11 o 12 (3 monedas) | 5 / 2 | se mece 40 px | no |
| 3 | 5,25 s | 9, 11, 12 o 15 (3 monedas) | 5 y el botón / 2 | se mece 80 px | sí |

En la variante 1 la mano se mece la mitad. Mover el botón (a la mano o fuera de ella) la hace estornudar.
Si al subir `speed` no dan tiempo las monedas (1,2 s para leer y 0,9 s por moneda), se piden menos.

**Puntos:** de 50 a 100 según el tiempo que sobre, menos 10 por estornudo, con un mínimo de 40.

## Sonidos

`moneda_coger`, `moneda_soltar`, `estornudo` y `caja`. Declarados y pedidos; aún no suenan.

## Assets

Imágenes propias en `assets/`, que salen de las fichas `tools/objetos/cobrar_*.mjs` con
`node tools/comic.mjs --objeto=<nombre> src/microgames/cobrar/assets`.

La mano con el billete, las tres monedas, el botón, la bandeja y el guante que enseña. Las caras de las monedas y el visor van por código.

## Archivos

`logic.ts` (reglas y posiciones, sin Phaser; tests en `logic.test.ts`), `view.ts` (dibujo) e `index.ts`
(contrato y bot).
