# EdeLP 2027

Fixture de todas las competiciones del club Estudiantes de La Plata para el año 2027, publicado con GitHub Pages.

## Cómo actualizar

Todos los datos están en `fixture.json`. La página (`index.html`) solo los muestra, así que para actualizar el fixture alcanza con editar ese archivo y subir el cambio a `main`. GitHub Pages publica solo en uno o dos minutos.

Campos de cada partido en `partidos`:

| Campo | Valores |
|---|---|
| `fecha` / `hasta` | `AAAA-MM-DD`; `hasta` solo si es una ventana de varios días |
| `hora` | `HH:MM` en hora argentina; solo si está confirmada (si no, se omite) |
| `comp` | `rec` (Recopa), `liga`, `sud` (Sudamericana), `ca` (Copa Argentina) |
| `rival` | texto libre |
| `estadio` | `Nombre corto, Ciudad` (ej. `Estadio UNO, La Plata`); tiene que entrar en una línea en el celular, si no la página achica la letra |
| `nota` | referencia interna; no se muestra en la página |
| `condicion` | `local`, `visitante`, `neutral`, `a_definir` |
| `estado` | `pendiente` (falta confirmar), `confirmado` (día, rival y estadio oficiales), `terminado` (ya se jugó; va junto con `resultado`) |
| `alternativo` | `true` si reemplaza a otro partido (no suma al conteo) |
| `condicional` | `true` si depende de que el equipo avance |
| `resultado` | solo en partidos terminados: `{"goles_favor": 2, "goles_contra": 1}`; opcional `"penales": "4-3"` (Estudiantes primero) y `"tipo"` (`victoria`, `derrota`, `empate`) si no se quiere calcular por los goles |

Al actualizar, cambiá también `actualizado` (fecha de los datos).

## Caché y modo sin conexión

`sw.js` es un service worker: con conexión trae siempre la última versión de la página y de los datos (sin esperar el caché de GitHub Pages) y sin conexión muestra la última versión guardada. No hace falta tocarlo al actualizar el fixture.

## En el iPhone

Abrí el sitio en Safari, tocá Compartir y elegí "Agregar a pantalla de inicio". Se abre a pantalla completa con el escudo como ícono.
