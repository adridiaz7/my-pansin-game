# Fuentes del montaje de la intro

La película terminada es `bocetos/intro-pelicula.html`: un solo archivo, con dibujos, música, efectos y voces dentro.

- `peli.js`: los planos, sus tiempos, la música (`TEMAS`) y los efectos sintéticos. Cuando un plano aparece varias veces, manda la última.
- `textos.mjs`: las frases, las cartelas y sus segundos. `voces.mjs`: la voz del rival y cómo se calculan todas, con la garganta del juego.
- `efectos.mjs`: los efectos grabados. `sonidos/`: los que no están en el juego. `risa.mjs` hace masculina la risa del rival.
- `musica/`: los temas, ya recortados por `musica.mjs`. Los enteros van en `musica/originales/`, que no está en git (se descargan de incompetech.com).
- `img/`: los dibujos ya pasados a cómic. `convierte.mjs` y `conv2.mjs` son los ajustes con que se convirtieron los primeros: solo de consulta.

El último plano acaba en «¿Pero dónde cojones estamos?» (2027-01-01). La campanilla y el hámster, que iban después, cierran ahora la escena jugable del abrazo (`src/ui/infinite/QuarrelView.ts`).

## Rehacer la película

Desde esta carpeta, con `<carpeta>` como ruta completa de una carpeta temporal que tenga copia de `peli.js` y de `img/`:

    node montar.mjs <carpeta> sprites/producto_barra sprites/producto_magdalena sprites/producto_cafe

y copiar `<carpeta>/intro.html` encima de `bocetos/intro-pelicula.html`.

## Comprobar

Con la misma carpeta: `ver3.mjs` saca fotogramas, `son.mjs` prueba los sonidos, `mezcla.mjs` mide los volúmenes de música y efectos y `vel.mjs` la fluidez.

## Mesas para elegir

`mesa-musica.mjs`, `mesa-efectos.mjs` y `mesa-voces.mjs` crean su página en `bocetos/` a partir de la película. No están en git: se generan solas.
