# Aguantar la puerta (`aguantar`)

Imprevisto (GDD §6.7): la puerta del baño se abre desde dentro porque Pansin empuja fuera de sí, y sale una
peste verde. El aprendiz la cierra a empujones. Por la rendija se ven sus dedos y un ojo desorbitado. Al
cerrarla se echa el pestillo y la puerta rebota; si se abre del todo, Pansin aparece en el
trono, con el periódico y cara de pocos amigos.

**Para jugarlo:** `npm run dev` y abre `?microgame=aguantar&difficulty=1&variant=1`.

## Controles

| Acción | Efecto |
|---|---|
| Botón de acción o Espacio | Un empujón: cierra un poco la puerta. |
| Tocar o hacer clic en la puerta | Lo mismo. Vale la puerta, el marco y las manos. |
| Mantener pulsado | Nada: solo cuentan las pulsaciones. |

Usa el botón de acción.

La apertura va de 0 (cerrada) a 1 (abierta de par en par) y empieza a medias.

- **Acierto:** llegar a 0.
- **Fallo:** llegar a 1 (portazo, en el acto) o que se acabe el tiempo. Sin tocar nada se pierde siempre.
- **Puntos:** de 50 a 100 según el tiempo que sobre.

**Límite al machaque:** la fuerza se recarga a 7 empujones por segundo, con una reserva de 1,3. Hasta ese ritmo
cada pulsación vale entera; más deprisa, el total no crece. Dos avisos a menos de 30 ms son la misma pulsación.

## Variantes

| `variant` | Qué pasa |
|---|---|
| 0 | Empuje constante. |
| 1 | Embestidas: empuja al 60 % y, una vez en cada tramo de 1,4 s, da un arreón de 0,3 s. Se anuncia 0,4 s antes: la puerta tiembla, se hincha y sale una admiración. |

El momento de cada embestida sale de `ctx.rng`. Al acabar cada tramo, Pansin ha empujado lo mismo que en la
variante 0, así que las dos cuestan igual en conjunto.

## Dificultades

| Dificultad | Duración | Empuje de Pansin (por segundo) | Cierra cada pulsación | Ritmo que basta | Se cierra en |
|---|---|---|---|---|---|
| 1 | 5 s | 0,15 | 0,068 | 4,5 por segundo | unos 3,5 s |
| 2 | 5 s | 0,2 | 0,0675 | 5,5 por segundo | unos 3,2 s |
| 3 | 4,5 s | 0,25 | 0,069 | 6,5 por segundo | unos 2,9 s |

Con menos de 3 pulsaciones por segundo se pierde siempre. Si al subir `speed` hay menos tiempo, la puerta se
mueve más deprisa en los dos sentidos: los ritmos no cambian. El aviso de la embestida no se acorta. Los
números están juntos al principio de `logic.ts`.

## Sonidos

`empujon` (cada pulsación que cuenta), `embestida`, `pestillo` (acierto) y `abierta` (fallo). Aún no suenan.

## Assets

Imágenes propias en `assets/`, que salen de las fichas `tools/objetos/aguantar_*.mjs` con
`node tools/comic.mjs --objeto=<nombre> src/microgames/aguantar/assets`.

Pansin a la rendija y en el trono, sus dedos, las manos del aprendiz, la puerta y la nube de peste. La pared es
la de `wall.ts`; el zócalo, la barra del pestillo y el sudor van por código.

## Archivos

| Archivo | Qué contiene |
|---|---|
| `logic.ts` | Las reglas, con todos los números. |
| `logic.test.ts` | Los tests de las reglas, incluidos los ritmos de pulsación. |
| `view.ts` | El dibujo. Lee la lógica y no decide nada. |
| `index.ts` | Une las dos y cumple el contrato. |
