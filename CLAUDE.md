# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Qué es

Mi Club muestra el fixture del año de un club de fútbol argentino, mes por mes, en una PWA que se instala en el celular. Es un sitio estático en GitHub Pages (https://renzobelve.github.io/mi-club/), sin backend, sin build y sin dependencias de frontend: `app.js` y `app.css` se editan y se publican tal cual. Todo el proyecto está en castellano rioplatense (UI, comentarios, docs y commits), y lo nuevo va igual.

El `README.md` documenta cada campo de `club.json` y `fixture.json`, y `tools/actualizar.md` tiene las reglas para cargar datos. Leelos antes de tocar datos.

## Comandos

```bash
python3 tools/validar.py              # valida todos los clubes; sale con 1 si hay errores (los avisos no frenan)
python3 tools/validar.py gelp         # un solo club
python3 tools/generar_club.py edelp   # regenera index.html, manifest, íconos y clubes.json (necesita Pillow)
for c in */club.json; do python3 tools/generar_club.py "${c%/club.json}"; done   # todos los clubes, después de tocar la plantilla
python3 -m http.server 8000           # desde la raíz; abrir http://localhost:8000/edelp/
```

No hay tests, linter ni `package.json`: `validar.py` es el único control. El servidor local tiene que correr en la raíz del repo, porque las páginas de cada club cargan `../app.js`, `../app.css` y `../sw.js`. Con `file://` no anda, porque la app pide los JSON con `fetch`.

Para publicar se hace push a `main`, y Pages tarda uno o dos minutos. Para ver si el deploy terminó: `gh api "repos/renzobelve/mi-club/actions/runs?per_page=1"`.

## Arquitectura

- **Un solo código y una carpeta por club.** En la raíz está lo común: `app.js`, `app.css`, `sw.js` y la portada `index.html`, que lista los clubes de `clubes.json`. Cada club (`edelp/`, `gelp/`) tiene sus datos (`club.json`, `fixture.json`, `escudo-fuente.png`) y los archivos generados (`index.html`, `manifest.webmanifest`, `icons/`).
- **Los generados no se editan a mano.** `<club>/index.html` sale de `tools/plantilla-club.html`, y `generar_club.py` lo pisa entero. Un cambio en el HTML de los clubes va en la plantilla, y después hay que regenerar todos. `clubes.json` también lo escribe el generador, y `validar.py` falla si le falta un club.
- **`app.js` es un solo bloque, sin módulos.** Saca el slug del club de la URL y trae `club.json` y `fixture.json` de esa carpeta con `cache: 'no-cache'`. Guarda la última copia en `localStorage` (`mi-club:<slug>`) para poder abrir sin conexión y arma toda la página con strings de HTML. Los datos de los JSON los carga desde la web una tarea automática, así que todo dato pasa por `esc()` antes de entrar al HTML. Lo nuevo también.
- **Colores.** `theme()` convierte los colores de `club.json` en variables CSS (`--loc`, `--vis`, `--neu`, `--stripes`) y les arma una versión para modo oscuro con `light-dark()`. Si visitante o neutral se parecen al color del club, cambian solos a otro. Cada competición se pinta con `--c-<id>`: los colores por defecto están en el `:root` de `app.css` (`liga`, `sud`, `lib`, `rec`, `sup`, `ca`), y `competiciones[].color` del fixture los reemplaza. Una competición sin color por defecto se ve gris (`--mute`).
- **`sw.js`.** Busca siempre la versión de la red primero (`cache: 'no-store'`) y usa el caché solo sin conexión. Cubre la portada y todos los clubes, porque cada club lo registra con scope `../`. Solo intercepta pedidos GET del mismo dominio: los pedidos a otros dominios (Google Fonts, o un contador externo) no pasan por él. No tiene una versión de caché que haya que subir.
- **Una regla de datos vive en varios archivos.** Un formato o un campo aparece a la vez en:
  - `app.js`: cómo se muestra.
  - `tools/validar.py`: qué acepta.
  - `README.md` y `tools/actualizar.md`: cómo se carga.
  - El `_ayuda` de cada `fixture.json`.

  Si cambiás uno, actualizá los demás. Ejemplos: los textos de `detalle` en las posiciones, `ronda`, `chance_victoria`, o que un partido con `resultado` cuenta como terminado.
- **Pensado para el celular.** El estadio, el `detalle` y otros textos tienen formatos fijos para que entren en un renglón, y `fit()` achica la letra del estadio hasta 12 px si hace falta. Un cambio visual se revisa en modo claro y oscuro y en pantallas angostas. Los cortes de `app.css` son 900, 760, 600 y 420 px.

## Actualización diaria automática

Una tarea programada corre todos los días a la 01:13 (hora argentina) siguiendo `tools/actualizar.md`, que es todo lo que sabe. Toca solo los `<club>/fixture.json` y la sección "Disparadores conocidos" de ese archivo. Valida y publica directo en `main`, con commits `Datos al AAAA-MM-DD: …`.

- Un cambio en las reglas de datos o en las fuentes va en `tools/actualizar.md`. Si no, la tarea no se entera.
- La tarea también hace push a `main`, así que hacé `git pull --rebase` antes de publicar.
- Los datos con `"ejemplo": true` sirven para probar el diseño con datos ficticios. Mientras un club tenga alguno, la tarea no lo actualiza. Se sacan revirtiendo el commit que los cargó.

## Cuidados

- GitHub Pages publica todo el repo (`.nojekyll`). Cualquier archivo commiteado, este también, queda público en `https://renzobelve.github.io/mi-club/<ruta>`. No commitees nombres reales de usuarios ni notas privadas.
- Los mensajes de commit van en castellano: cortos y describiendo el cambio que se ve (por ejemplo, `Ronda también en la card "Próximo partido"`).

## Estado del producto (hasta el 28/2/2027)

Mi Club está en etapa de laboratorio: se le siguen agregando cosas a medida que surgen ideas (decisión de Renzo, 2/12/2026). En paralelo corre un experimento de uso que mide si alguien vuelve a abrir la app por su cuenta.

- **Contador de aperturas:** está en `tools/plantilla-club.html` (ver "Contador de aperturas" en el README). La meta es 5 teléfonos, sumando los visitantes de la marca semanal de los dos clubes (en el panel de GoatCounter, `edelp/app/semana-2027-01-18` y `gelp/app/semana-2027-01-18`, sin barra inicial porque son eventos) y sin contar al autor: es la semana de la Fecha 1, que se juega del 22 al 24/1/2027. Las condiciones del KILL/CONTINUE del 28/2/2027 están en el memo. Hasta esa fecha no cambies las rutas, la versión de `count.v5.js`, el envío sin sesión (`ns=true`) ni el cálculo de la semana: los números dejarían de ser comparables. `validar.py` avisa si la plantilla pierde el contador.
- **Todo lo demás se puede cambiar.** No frenes una idea por el experimento. Si afecta la medición, decilo en una línea y seguí. Por ejemplo, un club nuevo suma teléfonos a la meta y trabajo a la tarea diaria. Algo que haga volver a la gente, como los avisos push, haría que el 28/2 se mida eso junto con la identidad del club.

El detalle está en `docs/memos/primer-hincha-que-vuelve.md`. Cuando se tome la decisión, borrá esta sección.
