# Actualización diaria de Mi Club

Instrucciones para la tarea programada que corre todos los días a la 01:13 (hora argentina). Cada corrida arranca de cero: este archivo es todo lo que sabe. Se publica directo en `main` (decisión de Renzo, 1/12/2026).

## Qué se puede tocar
- Solo `<slug>/fixture.json` de cada club y la sección **Disparadores conocidos** de este archivo.
- Nunca `app.js`, `app.css`, `sw.js`, `index.html`, `clubes.json`, `club.json`, los íconos ni nada en `tools/` (salvo esa sección). Si hace falta un cambio de diseño o de código, no lo hagas: avisalo en el resumen.

## Pasos
1. Fecha de hoy en Argentina: `TZ=America/Argentina/Buenos_Aires date +%F`. Usala en las búsquedas y en `actualizado`.
2. `git pull`. Clubes = carpetas con `club.json` (hoy `edelp` = Estudiantes de La Plata, `gelp` = Gimnasia y Esgrima La Plata). Leé `README.md` (campos) y el `_ayuda` de cada `fixture.json` (convenciones).
3. Para cada club, armá la lista de cosas a revisar:
   - Partidos con fecha anterior a hoy sin resultado.
   - Partidos de los próximos 14 días (programación: día, hora, estadio).
   - Los disparadores de abajo cuya fecha ya llegó o está por llegar.
   - Sorteos pendientes de las competiciones que juega (entradas de `sin_fecha`, rivales "A sortear").
4. Buscá novedades en la web (búsquedas cortas, en castellano, con el año). Tope orientativo: 25 búsquedas por corrida. Si no encontrás nada nuevo, terminá sin commit.
5. Editá los `fixture.json` según las reglas de abajo y poné `actualizado` con la fecha de hoy en cada club que cambió.
6. `python3 tools/validar.py` tiene que terminar sin errores. Si no podés arreglar un error, descartá ese cambio (`git checkout -- <archivo>`) y avisalo en el resumen. Nunca publiques con errores.
7. Commit y push:
   - `git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit` con título `Datos al AAAA-MM-DD: <resumen corto>` y, en el cuerpo, una línea por cambio con su fuente (URL). Terminá el mensaje con las líneas de atribución que indique la sesión.
   - `git -c push.negotiate=true push origin main`. Si el push falla por cambios remotos: `git pull --rebase` y reintentá una vez.
   - Verificá el deploy: `gh api "repos/renzobelve/mi-club/actions/runs?per_page=1"` (esperá a que termine; tiene que dar `success`). El proxy no deja usar curl contra github.io.
8. Resumen final (en castellano rioplatense, con voseo): si hubo cambios, qué cambió por club y con qué fuente; si dudaste de algo y no lo cargaste, decilo; si no hubo novedades, una sola línea "Sin novedades".

## Fuentes
- Oficiales: AFA (afa.com.ar), Liga Profesional (ligaprofesional.ar), CONMEBOL (conmebol.com), Copa Argentina (copaargentina.org), sitios y redes oficiales de los clubes.
- Medios grandes: TyC Sports, Olé, ESPN, Infobae, Clarín, La Nación, TNT Sports; de La Plata: El Día, 0221, Diario Hoy.
- Un dato entra si lo publica una fuente oficial o dos medios grandes que coinciden. Con una sola fuente no oficial, no lo cargues: anotalo en el resumen.
- Con dudas, no toques nada. Un dato que falta es mejor que uno falso.

## Reglas de datos
- `estado`:
  - `pendiente`: falta algo.
  - `confirmado`: día, rival y estadio publicados por la organización (AFA/LPF, CONMEBOL, Copa Argentina). Un partido confirmado tiene un solo día (sin `hasta`).
  - `terminado`: siempre con `resultado`.
- `hora`: solo si está confirmada, en hora argentina, `HH:MM`.
- `resultado`: `{"goles_favor": N, "goles_contra": N}` con los goles del club primero. Si hubo penales, `"penales": "4-3"` (el club primero) y `"tipo"` según quién pasó. Los goles son los de los 90/120 minutos.
- `condicion`: `local`, `visitante`, `neutral` o `a_definir`. El Estadio Único de La Plata cuenta siempre como `neutral`, también para Estudiantes y Gimnasia. Copa Argentina: `neutral`.
- `estadio`: "Nombre corto, Ciudad" (tiene que entrar en una línea en el celular).
  - Ejemplos: "Estadio UNO, La Plata" (cancha de Estudiantes), "El Bosque, La Plata" (cancha de Gimnasia), "La Bombonera, Buenos Aires", "Estadio Único, La Plata".
  - Sin dato: "A definir".
- `rival`: nombre corto habitual ("Boca Juniors", "River Plate", "Rosario Central", "Gimnasia LP" o "Estudiantes LP" en el clásico). Sin sorteo: "A sortear".
- Ventanas: mientras no haya día, un partido de liga va con `fecha` y `hasta` (ventana de la fecha) y estado `pendiente`. Cuando se publique la programación, se deja un solo día.
- Copas por eliminación:
  - Cada ronda futura va con `"condicional": true`.
  - Si el club avanza, a la ronda siguiente se le quita `condicional` cuando se conozca el cruce.
  - Si queda eliminado, borrá las rondas que ya no juega y actualizá la nota del mes y el `resumen` de la competición.
- No se cargan partidos alternativos (que dependen de un resultado todavía no jugado). Ejemplo: el 2º partido de la Recopa se carga recién con el resultado del 1º.
- `sin_fecha`:
  - Cuando se sortea una competición, actualizá el rival y la instancia de su entrada.
  - Cuando su primer partido queda `confirmado`, borrá la entrada. La app ya la oculta sola, pero así queda prolijo.
  - Si no queda ninguna, dejá `"sin_fecha": []`.
- `notas` (recuadros por mes): mantenelas al día. Borrá las que dejaron de ser ciertas, como las que dicen "puede cambiar" cuando ya se definió. Cada nota con su `mes` y `comp`.
- `temporada` (mapa del año): cuando un tramo pasa de borrador a oficial, cambiá su `tipo` a `oficial`. Ajustá `desde`/`hasta` si cambian.
- `competiciones[].resumen`: frase corta de cuándo se juega (ej. "desde el 22 de enero").
- Liga: cuando se sortee el fixture 2027, cargá todas las fechas que tengan día o ventana publicada, con rival y condición.
  - Si se conoce el orden de rivales pero no las fechas, agregá una nota en el mes en que empieza cada torneo con la lista ("F4 Boca (L), F5 …").
  - El clásico Estudiantes–Gimnasia se juega una vez por semestre: cargalo en los dos clubes con la condición correcta para cada uno.

## Disparadores conocidos
Mantené esta lista al día en cada corrida que cambie algo: sacá los cumplidos y agregá los nuevos que aparezcan. Fechas en hora argentina.

- **2/12/2026** — Final de la Copa Argentina 2026 (Boca vs Platense). El ganador es el 3er equipo de la Recopa de Campeones de Estudiantes. Actualizá la nota de enero de `edelp` con el nombre. El 2º partido se carga recién después del 10/1.
- **12/12/2026** — Final del Clausura 2026 (Estadio Único).
  - Si la gana Boca, Rosario Central, Argentinos Juniors o Independiente Rivadavia, Gimnasia pasa al repechaje de la Copa Libertadores 2027 en lugar de la Sudamericana. En ese caso:
    - Agregá la competición `lib` ("Copa Libertadores") en `gelp` con las fechas de la fase previa (calendario CONMEBOL 2027).
    - Sacá los partidos de la Sudamericana y su entrada de `sin_fecha`. Si queda eliminado en la fase 3 de la Libertadores, pasa a la Sudamericana: anotalo en una nota.
  - Si la gana otro, Gimnasia sigue en la Sudamericana.
  - En los dos casos, borrá la nota de febrero de `gelp` que dice "Puede cambiar a Libertadores".
- **Sorteo del fixture de la LPF 2027** (fecha a anunciar, probablemente diciembre): rivales, orden y localías de los dos clubes. Ver la regla de Liga.
- **Sede y horario de la Recopa** (Estudiantes vs Rosario Central, 10/1/2027; sede candidata: Estadio Único, sin oficializar).
- **26/12/2026** — Final del Reducido de la Primera Nacional: el ganador es el equipo 30 de la Liga 2027 (solo sirve si ya está el fixture).
- **10/1/2027** — Resultado de Estudiantes vs Rosario Central (Recopa). Si pierde, su 2º partido es el 13/1; si gana, el 16/1. El rival es el 3er equipo (ver 2/12).
- **17/3/2027** — Sorteo de grupos de la Copa Sudamericana: rivales y localías de los 6 partidos de grupo.
- **2/6/2027** — Sorteo de los playoffs de octavos de la Sudamericana.
- **Sorteo de la Copa Argentina 2027** (fecha a anunciar).
