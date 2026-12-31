# Fuentes del montaje de la intro

- `peli.js`: la película entera (planos, sonidos y tiempos). `img/`: los dibujos ya pasados a cómic.
- Para rehacer `intro.html` tras un cambio, desde la raíz del proyecto (necesita la ruta completa de esta carpeta):
  `node bocetos/intro-fuentes/montar.mjs <carpeta> sprites/producto_barra sprites/producto_magdalena sprites/producto_cafe`
  y copiarlo encima de `bocetos/intro-pelicula.html`.
- `ver3.mjs` saca fotogramas, `son.mjs` prueba los sonidos y `vel.mjs` mide la fluidez; todos reciben la misma carpeta.
- `convierte.mjs` y `conv2.mjs` son los ajustes con que se convirtieron los dibujos: solo de consulta, usan una copia temporal de `tools/comic.mjs`.
