# ¡Escóndelas! (Inspector de sanidad)

Imprevisto (GDD §6.7), desde el día 5. Hay que meter las cucarachas bajo el gorro de panadero mientras el
inspector, un enano con bigote postizo, está de espaldas. Si ve moverse una, se pierde.

**Para jugarlo:** `npm run dev` y abre `?microgame=esconder&difficulty=2`. También admite `variant`, `speed`,
`seed` y `rush=1`.

## Controles

| Acción | Efecto |
|---|---|
| Arrastrar una cucaracha al gorro | Se la traga en cuanto entra, sin soltar. |
| Quedarse quieto, soltar o pulsar mientras mira | Nada: es legal. |
| Mover una cucaracha mientras mira | Fallo. |

No usa el botón de acción. Solo manda un dedo.

## El inspector

Antes de mirar **siempre avisa**: se pone de perfil, con una exclamación y el bigote despegándose. Al mirar,
un foco tiñe el mostrador. Durante la **gracia** (foco flojo) todavía se puede frenar. Después, una cucaracha
puede moverse hasta la **tolerancia** desde donde estaba: el temblor de la mano no cuenta, arrastrar despacio sí.

## Variantes

| `variant` | Diferencia |
|---|---|
| 0 | El inspector avisa y mira. |
| 1 | Una cucaracha se escapa del gorro una vez, cuando él no mira. |
| 2 | Amago: después de la primera mirada, avisa y solo estornuda (ojos cerrados, sin peligro). |

## Dificultades

| Dificultad | Duración | Cucarachas | Miradas | Aviso | Mirada | Gracia | Tolerancia |
|---|---|---|---|---|---|---|---|
| 1 | 7,5 s | 2 | 1 | 600 ms | 900 ms | 200 ms | 18 px |
| 2 | 7,5 s | 3 | 2 | 500 ms | 800 ms | 150 ms | 14 px |
| 3 | 6,75 s | 3 | 2 | 400 ms | 700 ms | 150 ms | 14 px |

El primer aviso llega entre los 0,4 y los 0,55 s: ni yendo a 600 ms por cucaracha se acaba sin verle mirar. Con la jornada acelerada, los tiempos se encogen (el aviso
nunca baja de 350 ms) y, si no queda tiempo libre para esconderlas todas, mira una sola vez.

**Puntos:** de 50 a 100 según el tiempo que sobre.

## Sonidos

`coger`, `plop` (al gorro), `aire` (el aviso), `estornudo` (el amago) y `error` (te pilla).

## Assets

En `assets/`: las cuatro poses del inspector, el gorro y la cucaracha, sacados de `ref/objetos/` con las fichas de
`tools/objetos/`. La mirada, la exclamación, los pitidos y los ojos bajo el gorro se dibujan por código.
