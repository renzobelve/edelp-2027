# Mi Club

Fixture del año de cada club, mes por mes, para instalar como app en el celular. Publicado con GitHub Pages en https://renzobelve.github.io/mi-club/.

Cada club tiene su propia app en su carpeta (por ejemplo `edelp/` → https://renzobelve.github.io/mi-club/edelp/). El código es uno solo y lo comparten todos: una mejora o un arreglo llega a todos los clubes a la vez.

## Estructura

```
index.html          portada: lista de clubes (lee clubes.json)
clubes.json         lista de clubes (la genera tools/generar_club.py)
app.js, app.css     la app, común a todos los clubes
sw.js               service worker: siempre trae la última versión; sin conexión usa la última guardada
tools/
  generar_club.py   genera index.html, manifest e íconos de un club
  plantilla-club.html
edelp/              un club
  club.json         nombre de la app, título, descripción, colores, camiseta
  fixture.json      partidos y temporada
  escudo-fuente.png escudo original (PNG, ideal con fondo transparente)
  index.html, manifest.webmanifest, icons/   generados: no editar a mano
```

## Sumar un club

1. Crear la carpeta del club, por ejemplo `gelp/`.
2. Poner el escudo como `gelp/escudo-fuente.png`.
3. Crear `gelp/club.json` (ver campos abajo) y `gelp/fixture.json` (mismo formato que el de `edelp/`).
4. Correr `python3 tools/generar_club.py gelp` (necesita Pillow). Genera la página, el manifest, los íconos y actualiza la portada.
5. Subir los cambios a `main`. GitHub Pages publica en uno o dos minutos.

Si después se cambia el nombre de la app, la descripción o el escudo, hay que volver a correr el paso 4.

## club.json

| Campo | Valores |
|---|---|
| `nombre` | nombre completo del club |
| `app` | nombre de la app en la pantalla de inicio (corto) |
| `titulo` | título grande de la página (ej. `Estudiantes de La Plata`) |
| `subtitulo` | opcional: línea debajo del título (ej. `Fixture de competencias 2027`) |
| `descripcion` | no se muestra en la página: va en los datos de la app (pantalla de inicio, buscadores) |
| `colores.primario`, `colores.secundario` | `#RRGGBB` |
| `camiseta` | `bastones`, `banda-horizontal`, `banda-diagonal`, `mitades` o `liso` (la franja de arriba). También puede ser `{"patron": "...", "colores": ["#base", "#detalle"]}` |
| `condiciones` | opcional: `{"local": "#...", "visitante": "#...", "neutral": "#..."}` para forzar colores |

Colores de condición: **Local** usa el color primario del club (o el secundario si el primario es casi blanco). **Visitante** (azul oscuro) y **Neutral** (verde oscuro) cambian solos a otro color si se parecen al del club. El texto de cada etiqueta se pone blanco o negro según el fondo.

## fixture.json

`anio` es el año de la temporada. Todos los datos de partidos están en `partidos`:

| Campo | Valores |
|---|---|
| `fecha` / `hasta` | `AAAA-MM-DD`; `hasta` solo si es una ventana de varios días |
| `hora` | `HH:MM` en hora argentina; solo si está confirmada (si no, se omite) |
| `comp` | id de una competición de `competiciones` (por ejemplo `rec`, `liga`, `sud`, `lib`, `ca`) |
| `rival` | texto libre |
| `estadio` | `Nombre corto, Ciudad` (ej. `Estadio UNO, La Plata`); tiene que entrar en una línea en el celular, si no la página achica la letra |
| `nota` | referencia interna; no se muestra en la página |
| `condicion` | `local`, `visitante`, `neutral`, `a_definir` |
| `estado` | `pendiente` (falta confirmar), `confirmado` (día, rival y estadio oficiales), `terminado` (ya se jugó; va junto con `resultado`) |
| `alternativo` | `true` si reemplaza a otro partido (no suma al conteo) |
| `ronda` | a qué fecha o instancia pertenece: `Fecha 3` (Liga y fases de grupos), `Octavos de final`, `Cuartos de final`, `Semifinal`, `Final`, `32avos de final`, `Playoff de octavos`… Se ve debajo de la competición, en la card del partido y en "Próximo partido" |
| `condicional` | no se usa: las fases que el club todavía no aseguró no se cargan (se cargan cuando clasifica). El validador lo rechaza, también en los tramos de `temporada` |
| `chance_victoria` | entero de 0 a 100: chance de victoria del club según las cuotas previas al partido. Solo en partidos sin resultado. Se ve en "Próximo partido"; sin el campo, ahí dice "Sin definir" |
| `resultado` | solo en partidos terminados: `{"goles_favor": 2, "goles_contra": 1}`; opcional `"goleadores"` (ver "Goleador"), `"penales": "4-3"` (el club primero) y `"tipo"` (`victoria`, `derrota`, `empate`) si no se quiere calcular por los goles |

`sin_fecha` lista las competiciones que todavía no tienen fecha definida (sección "Todavía sin fecha"), con los mismos campos que un partido más `fecha_texto` e `instancia`. Cada entrada se oculta sola cuando su competición (`comp`) tiene algún partido `confirmado` o `terminado` en `partidos`; cuando no queda ninguna, la sección desaparece.

`posiciones` arma la sección "Posiciones" (debajo de "Próximo partido"): una línea por cada tabla o instancia en la que está el club. La sección se ve siempre, también antes de que arranquen los torneos: una línea sin `pos` ni `instancia` dice "Sin definir", y cada competición de `competiciones` que no tenga ninguna línea suma una así. Las líneas se muestran en el orden de `competiciones`.

| Campo | Valores |
|---|---|
| `comp` | id de una competición de `competiciones` |
| `etiqueta` | subtítulo de la línea: `Torneo Apertura`, `Torneo Clausura`, `Tabla Anual`, `Copa Triangular`, `Copa Internacional`, `Copa Nacional`, `Playoffs del Apertura` |
| `pos`, `de`, `pts`, `pj` | tablas: posición del club, cantidad de equipos, puntos y partidos jugados. Se ve "12°" y "de 30 · 16 pts · 8 PJ" |
| `detalle` | opcional: tercer renglón, debajo de la etiqueta. Formatos fijos: "A la espera de inicio" (Liga antes de la primera fecha), "Clasificando a los Playoffs", "A 3 puntos de clasificar a los Playoffs", "Clasificando a Libertadores 2028", "Clasificando a Sudamericana 2028", "A 3 puntos de clasificar a Sudamericana", "Igualado con el 16°", "Igualado con el último de Sudamericana", "En fase de grupos", "En 32avos de final", "Eliminado en …", "Campeón". "Clasificando…" y "Campeón" se ven en verde. Reglas en `tools/actualizar.md` |
| `instancia`, `estado` | eliminación directa: instancia en la que está (`32avos`, `Octavos`, `Final`…) y `en_carrera`, `eliminado` o `campeon` (con `campeon` no hace falta `instancia`) |

Una línea lleva `pos` o `instancia`, no las dos. Sin ninguna de las dos (solo `comp` y, si hace falta, `etiqueta`) es una línea "Sin definir": la competición todavía no arrancó para el club.

`temporada` arma el mapa del año, arriba de todo: una línea por competición con sus `tramos`. En el celular el año se ve en dos semestres ("Enero a junio" y "Julio a diciembre"); en la web, en una fila.

| Campo | Valores |
|---|---|
| `comp` | id de una competición de `competiciones` |
| `tramos` | lista de `{"desde": "MM-DD", "hasta": "MM-DD", "tipo": ..., "etiqueta": ...}`. Vacía (`[]`) si la competición todavía no tiene fecha: se ve como una línea de texto al final ("Copa Argentina · sin fecha") |
| `tipo` | `oficial` o `borrador` (con fecha: tramo relleno) y `pendiente` (sin días fijados: contorno punteado). Solo fases que el club ya aseguró: no hay tramos condicionales |
| `etiqueta` | opcional: nombre corto de la fase (`Apertura`, `Clausura`, `Grupos`). Sin etiqueta se ven las fechas ("10–16 ene"). Nunca se corta: si no entra en el tramo va a la derecha, o no va |

Para probar el diseño con datos ficticios en la app publicada, cada partido, nota o línea de posiciones inventada lleva `"ejemplo": true`. El validador los acepta (aunque tengan resultados con fecha futura) y avisa cuántos hay; la actualización automática no toca un club que los tenga. Se borran revirtiendo el commit que los cargó.

Cada competición en `competiciones` puede llevar `color` (`#RRGGBB`); si no, usa el color por defecto de su id. Al actualizar, cambiar también `actualizado` (fecha de los datos).

`goleador_torneo` arma la card "Goleador" (debajo de Posiciones): el goleador del club en el torneo de Liga en curso, solo fase regular. Los goles de cada jugador los suma la app con los `resultado.goleadores` de los partidos de Liga "Fecha N" desde `desde`.

| Campo | Valores |
|---|---|
| `resultado.goleadores` | en cada partido terminado: un nombre por gol del club (`"En contra"` para un gol en contra del rival). Tantos como `goles_favor`; nombre y apellido completos, siempre escritos igual |
| `goleador_torneo.etiqueta`, `.desde` | torneo en curso (`Torneo Apertura` o `Torneo Clausura`) y su primer día (`AAAA-MM-DD`) |
| `goleador_torneo.goles`, `.empatados` | goles del goleador del torneo (todos los clubes) y cuántos jugadores los tienen. Sin `goles`, la card no compara |
| `goleador_torneo.terminado` | `true` cuando terminó la fase regular del torneo: el detalle va en pasado |

Textos: "A 3 del goleador del torneo", "Goleador del torneo" (o ", compartido" si lo empata un jugador de otro club), "Sin goles todavía" y, antes de la primera fecha, "Sin definir". Con empate en el club van todos los nombres en la misma card.

## En el iPhone

Abrir el club en Safari, tocar Compartir y elegir "Agregar a pantalla de inicio". Se abre a pantalla completa con el escudo del club como ícono. Dentro de la app, deslizar hacia abajo desde arriba de todo recarga.

## Contador de aperturas

Las páginas de los clubes cuentan sus aperturas con GoatCounter (https://miclub.goatcounter.com), que no usa cookies. El código está en `tools/plantilla-club.html` y carga una versión fija del script de GoatCounter (`count.v5.js`, con hash de integridad), así que lo que se cuenta no cambia durante el experimento.

- Cada carga de la página, y cada vuelta a primer plano después de 30 minutos, se registra como `/<club>/app` si se abrió desde la pantalla de inicio o como `/<club>/web` si se abrió en el navegador.
- Además, la app de la pantalla de inicio manda una sola marca por semana, `/<club>/app/semana-<lunes>` (por ejemplo `/gelp/app/semana-2027-01-18`), al abrirse o al volver a primer plano. Si el envío falla, lo vuelve a intentar la próxima vez.
- Sin conexión o desde `localhost` no se cuenta nada.

**Cómo leer el número.** La marca semanal es un evento, y GoatCounter les saca la barra inicial: en el panel aparece como `<club>/app/semana-<lunes>` (por ejemplo `gelp/app/semana-2027-01-18`). Sus visitantes son la cantidad de teléfonos que abrieron esa app esa semana. La marca va sin sesión, así que GoatCounter no junta dos teléfonos iguales en la misma red. Un teléfono con las dos apps suma una vez en cada club, y reinstalar la app la vuelve a contar. En cambio, los visitantes de `/<club>/app` no sirven para contar personas: GoatCounter junta los teléfonos que comparten red y modelo, y cuenta como varias a una misma persona que la abre en días distintos. La semana se calcula con la hora del teléfono, así que la zona horaria del panel no la afecta.

**Para que tus visitas no sumen,** tocá 5 veces seguidas "Datos al …", al pie de la página. Un aviso dice si tus visitas "ya no suman" o si "vuelven a sumar". Mientras están afuera, el pie dice "· no suma".

En el iPhone, cada app de la pantalla de inicio guarda sus datos aparte de Safari: hacelo dentro de cada app instalada y también en Safari, y revisá que el pie diga "· no suma". La marca se pierde si reinstalás la app. En la computadora funciona igual, con clics.

## Actualización automática

Una tarea programada corre todos los días a la 01:13 (hora argentina), busca novedades de cada club y publica directo en `main`. Sigue `tools/actualizar.md` (reglas, fuentes y disparadores) y antes de publicar corre `python3 tools/validar.py`, que frena cualquier dato inválido.
