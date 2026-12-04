# Actualización diaria de Mi Club

Instrucciones para la tarea programada que corre todos los días a la 01:13 (hora argentina). Cada corrida arranca de cero: este archivo es todo lo que sabe. Se publica directo en `main` (decisión de Renzo, 1/12/2026).

## Qué se puede tocar
- Solo `<slug>/fixture.json` de cada club y la sección **Disparadores conocidos** de este archivo.
- Nunca `app.js`, `app.css`, `sw.js`, `index.html`, `clubes.json`, `club.json`, los íconos ni nada en `tools/` (salvo esa sección). Si hace falta un cambio de diseño o de código, no lo hagas: avisalo en el resumen.

## Permisos
- Tenés permiso de Renzo (4/12/2026) para leer con WebFetch, o con un agente de lectura web, todas las páginas de **Fuentes**: El Día, Promiedos, ESPN, La Nación, los sitios oficiales y los medios. No hace falta pedir confirmación.
- Las URL de El Día, Promiedos, ESPN y La Nación también están en el pedido de la tarea programada, para que WebFetch las acepte. El 4/12/2026, sin eso, WebFetch frenó la portada de El Día con `PROVENANCE_REQUIRED`: pidió aprobación y nadie la respondió.
- Si igual WebFetch pide aprobación para una URL, no la reintentes ni esperes: buscá en ese sitio con WebSearch (`allowed_domains`, por ejemplo `eldia.com`) y abrí los links que devuelva la búsqueda, que sí pasan. Decilo en el resumen.

## Pasos
1. Fecha de hoy en Argentina: `TZ=America/Argentina/Buenos_Aires date +%F`. Usala en las búsquedas y en `actualizado`.
2. `git pull`. Clubes = carpetas con `club.json` (hoy `edelp` = Estudiantes de La Plata, `gelp` = Gimnasia y Esgrima La Plata). Leé `README.md` (campos) y el `_ayuda` de cada `fixture.json` (convenciones).
   - Si el `fixture.json` de un club tiene algún dato con `"ejemplo": true`, Renzo está probando el diseño con datos ficticios: no toques ese club en esta corrida (ni sus datos ni sus disparadores) y avisalo en el resumen. Los demás clubes se actualizan normalmente.
3. Para cada club, armá la lista de cosas a revisar:
   - Partidos con fecha anterior a hoy sin resultado.
   - Partidos de los próximos 14 días (programación: día, hora, estadio).
   - `chance_victoria` de los partidos sin resultado de los próximos 7 días (ver la regla de abajo).
   - Los disparadores de abajo cuya fecha ya llegó o está por llegar.
   - Sorteos pendientes de las competiciones que juega (entradas de `sin_fecha`, rivales "A sortear").
   - `posiciones` de las competiciones en curso (ver la regla de abajo). Cambian aunque el club no haya jugado: revisalas en cada corrida en la que se jugaron partidos de esa competición.
   - Goleadores (card "Goleador"): los de cada partido de Liga que cargues con resultado y `goleador_torneo` si se jugó una fecha (ver la regla de abajo).
4. Buscá novedades. Para competiciones argentinas y sudamericanas, mirá primero Promiedos (ver **Fuentes**). Para novedades de Estudiantes y Gimnasia, leé la sección de deportes de El Día (ver **Fuentes**), que suele publicarlas antes que el resto. Después buscá en la web (búsquedas cortas, en castellano, con el año). Tope orientativo: 25 búsquedas por corrida. Si no encontrás nada nuevo, terminá sin commit.
5. Editá los `fixture.json` según las reglas de abajo y poné `actualizado` con la fecha de hoy en cada club que cambió.
6. `python3 tools/validar.py` tiene que terminar sin errores. Si no podés arreglar un error, descartá ese cambio (`git checkout -- <archivo>`) y avisalo en el resumen. Nunca publiques con errores.
   - Si avisa algo de `tools/plantilla-club.html` o de un `index.html`, no lo arregles (no podés tocar esos archivos): copiá el aviso en el resumen, porque afecta el contador de aperturas.
7. Commit y push:
   - `git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit` con título `Datos al AAAA-MM-DD: <resumen corto>` y, en el cuerpo, una línea por cambio con su fuente (URL). Terminá el mensaje con las líneas de atribución que indique la sesión.
   - `git -c push.negotiate=true push origin main`. Si el push falla por cambios remotos: `git pull --rebase` y reintentá una vez.
   - Verificá el deploy: `gh api "repos/renzobelve/mi-club/actions/runs?per_page=1"` (esperá a que termine; tiene que dar `success`). El proxy no deja usar curl contra github.io.
8. Resumen final (en castellano rioplatense, con voseo): si hubo cambios, qué cambió por club y con qué fuente; si dudaste de algo y no lo cargaste, decilo; si no hubo novedades, una sola línea "Sin novedades".
   - "Sin novedades" es solo para una corrida que revisó todo y no encontró nada para cambiar.
   - Si algo impidió terminar la revisión o publicar, empezá el resumen con "Corrida incompleta:" y decí qué falló y qué quedó sin hacer (pedido de Renzo, 2/12/2026). Casos: `git pull` falló; no respondió ninguna fuente (ni Promiedos, ni El Día, ni la búsqueda web); el validador te obligó a descartar cambios; el push o el deploy fallaron. Lo que sí se publicó también va en el resumen.
   - Que Promiedos no muestre nada útil con WebFetch no cuenta como falla si seguiste con las demás fuentes.

## Fuentes
- Oficiales: AFA (afa.com.ar), Liga Profesional (ligaprofesional.ar), CONMEBOL (conmebol.com), Copa Argentina (copaargentina.org), sitios y redes oficiales de los clubes.
- Medios grandes: TyC Sports, Olé, ESPN, Infobae, Clarín, La Nación, TNT Sports; de La Plata: El Día, 0221, Diario Hoy.
- Promiedos (promiedos.com.ar): para competiciones argentinas y sudamericanas (Liga Profesional, Primera Nacional, Copa Argentina, Libertadores, Sudamericana). Usa datos de Opta (Stats Perform). Es lo primero que se mira para resultados, programación y cuadros.
  - Equipos: Estudiantes https://www.promiedos.com.ar/team/estudiantes-de-la-plata/igh, Gimnasia https://www.promiedos.com.ar/team/gimnasia-la-plata/iia.
  - Competiciones: Liga Profesional https://www.promiedos.com.ar/league/liga-profesional/hc, Primera Nacional https://www.promiedos.com.ar/league/primera-nacional/ebj, Copa Argentina https://www.promiedos.com.ar/league/copa-argentina/gea, Libertadores https://www.promiedos.com.ar/league/libertadores/bac, Sudamericana https://www.promiedos.com.ar/league/conmebol-sudamericana/dij. Cada partido tiene su página (`/game/...`), enlazada desde la portada y desde la competición.
  - La página carga los datos con JavaScript. Si tenés navegador (herramientas `mcp__remote-browser__*`), usalo. Con WebFetch suelen salir los marcadores, pero faltan fecha, hora y estadio, y queda texto "Loading...". Si no sale nada útil, seguí con las demás fuentes.
  - Horarios: no tomes la `hora` de Promiedos. Desde la nube muestra los horarios en otra zona horaria: el 1/12/2026 daba 3 horas menos que la hora argentina (Man City–Leeds, 19:30 en Inglaterra, figuraba 13:30). En partidos de noche hasta el día puede correrse. La hora sale de la organización o de los medios, y el día de un partido nocturno confirmalo también ahí.
  - Homónimos: "Estudiantes" a secas es Estudiantes de Río Cuarto, y "Gimnasia y Esgrima" a secas es otro Gimnasia (Mendoza o Jujuy). Los nuestros figuran como "Estudiantes de La Plata" y "Gimnasia y Esgrima La Plata".
  - En la tabla "Resultados" de la página de un equipo, el marcador va local–visitante, no el club primero (el color indica victoria, empate o derrota). L/V es la localía nominal: la `condicion` sale de las reglas de abajo (por ejemplo, el Estadio Único y las finales en cancha neutral son `neutral` aunque Promiedos diga L o V).
  - Si una competición no aparece en Promiedos (por ejemplo, la Recopa de Campeones de AFA), usá las demás fuentes.
- El Día (https://www.eldia.com/deportes), diario de La Plata (pedido de Renzo, 3/12/2026): suele ser el primero en publicar novedades de Estudiantes y Gimnasia (sedes, horarios, sorteos, fixture). Leé esa página en cada corrida, antes de buscar en la web.
  - Con WebFetch funciona: trae los titulares con su link. Pedile los titulares de Estudiantes y Gimnasia; la página es larga, así que si no aparecen, leé la continuación (offset). En los titulares los clubes figuran también por su apodo: Estudiantes es el "Pincha" o el "León", y Gimnasia es el "Lobo" o el "Tripero".
  - Los titulares de la portada no tienen fecha. Abrí la nota que te interese: la fecha y la hora aparecen arriba (por ejemplo, "Jueves, 03 de diciembre de 2026 a las 21:16"). Alcanza con las notas publicadas desde la corrida anterior (el día anterior a la 01:13): las más viejas ya se revisaron.
  - Cuenta como un medio grande, no como fuente oficial: lo que publica solo El Día no se carga en `fixture.json`. Anotalo en el resumen como adelanto y, si está ligado a un partido o a un disparador, sumalo como dato a confirmar en **Disparadores conocidos**.
- ESPN, para los goleadores de cada partido de Liga (card "Goleador"):
  - Resultados del club, con el link de cada partido: Estudiantes https://www.espn.com.ar/futbol/equipo/resultados/_/id/8/liga/ARG.1, Gimnasia https://www.espn.com.ar/futbol/equipo/resultados/_/id/9/liga/ARG.1.
  - Ficha del partido (https://www.espn.com.ar/futbol/partido/_/juegoId/<número>): arriba están los goles con el minuto, primero los del local y después los del visitante. "EC" es un gol en contra: cuenta para el equipo en cuya lista aparece, aunque lo haya hecho un jugador del rival. Si no queda claro de qué lado está un gol, fijate en las formaciones.
  - ESPN a veces escribe los nombres sin tildes o con otra grafía ("Edwin Cetre" es Edwuin Cetré). Si el jugador ya figura en otro partido, copiá esa forma.
- La Nación, tabla de goleadores del torneo en curso (solo fase regular): https://canchallena.lanacion.com.ar/futbol/torneo-apertura/goleadores/ y https://canchallena.lanacion.com.ar/futbol/torneo-clausura/goleadores/. Muestra los 30 primeros, con el nombre abreviado y el club en el escudo ("Escudo de Gimnasia (LP)").
- Un dato entra si lo publica una fuente oficial o dos medios grandes que coinciden. Promiedos cuenta como un medio grande, no como fuente oficial: para `confirmado` sigue haciendo falta la organización. Con una sola fuente no oficial, no lo cargues: anotalo en el resumen.
- Con dudas, no toques nada. Un dato que falta es mejor que uno falso.

## Reglas de datos
- `estado`:
  - `pendiente`: falta algo.
  - `confirmado`: día, rival y estadio publicados por la organización (AFA/LPF, CONMEBOL, Copa Argentina). Un partido confirmado tiene un solo día (sin `hasta`).
  - `terminado`: siempre con `resultado`.
- `hora`: solo si está confirmada, en hora argentina, `HH:MM`.
- `resultado`: `{"goles_favor": N, "goles_contra": N}` con los goles del club primero. Si hubo penales, `"penales": "4-3"` (el club primero) y `"tipo"` según quién pasó. Los goles son los de los 90/120 minutos.
- `ronda` (pedido de Renzo): a qué fecha o instancia pertenece el partido. Liga y fases de grupos o triangular: "Fecha N", con el número que publica la organización o Promiedos. Eliminación directa: "32avos de final", "16avos de final", "Playoff de octavos", "Octavos de final", "Cuartos de final", "Semifinal" o "Final". Todo partido nuevo la lleva.
- `condicion`: `local`, `visitante`, `neutral` o `a_definir`. El Estadio Único de La Plata cuenta siempre como `neutral`, también para Estudiantes y Gimnasia. Copa Argentina: `neutral`.
- `estadio`: "Nombre corto, Ciudad" (tiene que entrar en una línea en el celular).
  - Ejemplos: "Estadio UNO, La Plata" (cancha de Estudiantes), "El Bosque, La Plata" (cancha de Gimnasia), "La Bombonera, Buenos Aires", "Estadio Único, La Plata".
  - Sin dato: "A definir".
- `rival`: nombre corto habitual ("Boca Juniors", "River Plate", "Rosario Central", "Gimnasia LP" o "Estudiantes LP" en el clásico). Sin sorteo: "A sortear".
- Ventanas: mientras no haya día, un partido de liga va con `fecha` y `hasta` (ventana de la fecha) y estado `pendiente`. Cuando se publique la programación, se deja un solo día.
- Fases no aseguradas (pedido de Renzo): en el calendario solo van los partidos de fases que el club ya tiene aseguradas. En las copas, hoy, la fase de grupos de la Sudamericana; en la Liga, la fase regular.
  - Las rondas siguientes (playoffs de octavos, octavos, cuartos… y los playoffs de la Liga) no se cargan. Cuando el club clasifica, se carga esa ronda con lo que se sepa (ventana o día, rival, estadio).
  - No uses `condicional`, ni en los partidos ni en los tramos de `temporada`: el validador lo rechaza.
  - Si queda eliminado, actualizá la nota del mes y su línea de `posiciones`.
- No se cargan partidos alternativos (que dependen de un resultado todavía no jugado). Ejemplo: el 2º partido de la Recopa se carga recién con el resultado del 1º.
- `sin_fecha`:
  - Cuando se sortea una competición, actualizá el rival y la instancia de su entrada.
  - Cuando su primer partido queda `confirmado`, borrá la entrada. La app ya la oculta sola, pero así queda prolijo.
  - Si no queda ninguna, dejá `"sin_fecha": []`.
- `notas` (recuadros por mes): mantenelas al día. Borrá las que dejaron de ser ciertas, como las que dicen "puede cambiar" cuando ya se definió. Cada nota con su `mes` y `comp`.
- `temporada` (mapa del año): una línea por competición con sus `tramos` (campos en el README).
  - `tipo`: `oficial` o `borrador` si la fase tiene fechas (la app los dibuja igual, rellenos); `pendiente` si todavía no tiene días fijados (punteado). Cuando un tramo pasa de borrador a oficial, cambiá su `tipo` a `oficial`. Ajustá `desde`/`hasta` si cambian.
  - Solo las fases que el club ya aseguró, igual que en el calendario. Cuando clasifica a la fase siguiente (playoffs, octavos…), agregá su tramo.
  - `etiqueta`: nombre corto de la fase ("Apertura", "Clausura", "Grupos") o ninguna, y la app muestra las fechas. No la alargues: no se corta, y si no entra no se ve.
  - Competición sin fecha (por ejemplo, la Copa Argentina antes del sorteo): `"tramos": []`. Cuando tenga fechas, cargale su tramo.
- `chance_victoria` (card "Próximo partido"): chance de victoria del club, entero de 0 a 100.
  - Sale de las cuotas 1-X-2 de "Pronósticos previos al partido", en la página del partido en Promiedos (`/game/...`).
  - Cálculo: `100 × (1/cuota del club) ÷ (1/cuota 1 + 1/cuota X + 1/cuota 2)`, redondeado a entero. Ejemplo: 1.6 / 3.5 / 6.3 → el equipo "1" tiene 58.
  - "1" es el equipo de la izquierda en el encabezado del partido (el primero del marcador) y "2" el de la derecha. El título de la página a veces los invierte: guiate por el encabezado. Si no está claro de qué lado está el club, no cargues el dato.
  - Cargalo en los partidos sin resultado de los próximos 7 días que tengan cuotas, y actualizalo en cada corrida hasta el partido. Sin cuotas, no pongas el campo: la app muestra "Sin definir".
  - Al cargar el resultado, borrá `chance_victoria`.
  - Alcanza con Promiedos como única fuente: es una estimación, no un dato del partido. En la app solo se muestra el porcentaje, sin cuotas ni casas de apuestas.
- `posiciones` (sección "Posiciones"): una línea por tabla o instancia en la que está el club, solo de competiciones de `competiciones`. Campos en el README.
  - Antes de que el club juegue su primer partido de una competición, su línea va sin `pos` ni `instancia` (la app muestra "Sin definir"), solo con `comp`, `etiqueta` y, en las copas, `detalle`. Hoy están así todas: no las borres; completalas cuando corresponda.
  - Etiquetas fijas (pedido de Renzo): Liga "Torneo Apertura" / "Torneo Clausura" y "Tabla Anual"; Recopa "Copa Triangular"; Sudamericana y Libertadores "Copa Internacional"; Copa Argentina "Copa Nacional"; playoffs de la Liga "Playoffs del Apertura" / "Playoffs del Clausura".
  - Liga: dos líneas, el torneo en curso (`etiqueta` "Torneo Apertura" o "Torneo Clausura") y "Tabla Anual", las dos con `de: 30`. Se completan después del primer partido jugado de la Liga. Cuando arranca el Clausura, la línea del Apertura pasa a ser la del Clausura.
  - Playoffs de la Liga: si el club entra, agregá `{"comp": "liga", "etiqueta": "Playoffs del Apertura", "instancia": "Octavos", "estado": "en_carrera"}` y actualizala ronda a ronda. Si queda afuera, `eliminado` con la instancia en la que perdió; si gana la final, `campeon`. Sacala cuando arranque el Clausura.
  - Grupos (Sudamericana, Libertadores) y triangulares (Recopa): línea de tabla con su etiqueta fija y `de` igual a la cantidad de equipos del grupo. La letra del grupo va en el `detalle`: "En fase de grupos" hasta el sorteo, "En el Grupo X" desde el sorteo. Al terminar esa fase, reemplazala por una línea de instancia con la misma etiqueta.
  - Eliminación directa (Copa Argentina y rondas de las copas): línea con `instancia` y `estado`, que se completa cuando el club juega su primer partido de esa competición. Si queda eliminado, `eliminado` con la instancia en la que perdió; si sale campeón, `campeon`. Las líneas de competiciones terminadas quedan hasta fin de año.
  - `detalle` (tercer renglón; pedido de Renzo). Usá exactamente estos formatos (el validador los revisa). Con 1 es "A 1 punto"; si la diferencia es 0 (mismos puntos, abajo por diferencia de gol), "Igualado con el 16°" (torneo) o "Igualado con el último de Sudamericana" (anual). Los formatos están pensados para entrar en un renglón en el celular: no los alargues.
    - Liga, antes del primer partido del torneo: "A la espera de inicio" en las dos líneas (pedido de Renzo). Reemplazalo cuando se juegue la primera fecha.
    - Liga, "Torneo Apertura" o "Torneo Clausura", desde el primer partido: si está entre los 16 primeros, "Clasificando a los Playoffs". Si no, X = puntos del 16° − puntos del club: "A X puntos de clasificar a los Playoffs".
    - Liga, "Tabla Anual", desde el primer partido: los lugares de copa se corren según quién gane el Apertura, el Clausura y la Copa Argentina, así que no los calcules: usá las zonas que marca Promiedos en la "Tabla anual" (colores con leyenda debajo de la tabla; sacale una captura para verlos). Si el club está en cualquier zona de Libertadores (incluida la 2da fase), "Clasificando a Libertadores <anio + 1>"; en zona de Sudamericana, "Clasificando a Sudamericana <anio + 1>". Si no, X = puntos del último equipo en zona de Sudamericana − puntos del club: "A X puntos de clasificar a Sudamericana". Si no podés ver las zonas, no pongas `detalle` en esa línea y avisalo en el resumen.
    - Copas (Sudamericana, Libertadores, Copa Argentina, Recopa y los playoffs de la Liga): la fase en la que está el club, aunque se repita con la instancia de la derecha: "En el triangular", "En fase de grupos", "En el Grupo C", "En 32avos de final", "En 16avos de final", "En octavos de final", "En cuartos de final", "En semifinales", "En la final". Va desde antes del primer partido (la fase en la que entra el club). Si queda eliminado, "Eliminado en <fase>" (ej. "Eliminado en fase de grupos", "Eliminado en octavos de final"); si sale campeón, "Campeón".
  - Cargá primero los resultados: `pj` tiene que cerrar con los partidos terminados del club en esa tabla (el validador avisa si hay más PJ que partidos terminados cargados).
  - Fuente: la tabla de Promiedos (página de la competición) o la oficial de la organización alcanza sola, siempre que cierre con los resultados ya cargados. Junto con `chance_victoria` y los goleadores, son las únicas excepciones a la regla de dos fuentes.
- Goleadores (card "Goleador", pedido de Renzo): el goleador del club en el torneo de Liga en curso (Apertura y después Clausura), solo en la fase regular. Las copas y los playoffs no cuentan.
  - `resultado.goleadores`: en cada partido de Liga que cargues con resultado (también los de playoffs y los de copas, si los tenés a mano), un nombre por gol del club, en el orden de los goles: `["Guido Carrillo", "Guido Carrillo", "En contra"]`. Un gol en contra del rival va como `"En contra"`. Tiene que haber tantos como `goles_favor` (el validador lo revisa); sin goles, `[]`.
  - Nombres: nombre y apellido completos, con tildes ("Edwuin Cetré", no "E. Cetré"). Si el jugador ya figura en otro partido, copiá exactamente esa forma: dos formas distintas parten sus goles en dos (el validador avisa).
  - `goleador_torneo`: `{"etiqueta": "Torneo Apertura", "desde": "2027-01-01", "goles": 11, "empatados": 1}`, más su `_ayuda`, que no se toca.
    - `etiqueta` y `desde`: el torneo en curso y su primer día. La app suma los goleadores de los partidos de Liga "Fecha N" desde ese día. Apertura: `desde` es el 1/1 del año.
    - `goles`: los del goleador del torneo (todos los clubes); `empatados`: cuántos jugadores tienen esa cantidad. Salen de la tabla de La Nación del torneo en curso; actualizalos en cada corrida en la que se jugó una fecha. Antes de la primera fecha no van.
    - `terminado: true` cuando se jugó la última fecha de la fase regular del torneo: la card pasa a decir "Terminó a 3 del goleador del torneo" o "Fue el goleador del torneo".
    - Paso al Clausura: cuando el club juega su primer partido del Clausura, cambiá `etiqueta` a "Torneo Clausura", `desde` al día de la primera fecha del Clausura, `goles` y `empatados` a los del Clausura, y sacá `terminado`. Hasta entonces la card sigue mostrando el Apertura.
    - Si la tabla de La Nación no cierra con lo cargado (por ejemplo, el goleador del club tiene más goles que el del torneo), no cambies `goles` y avisalo en el resumen: el validador frena ese caso.
  - Fuente: la ficha de ESPN alcanza sola para los goleadores de un partido, siempre que cierren con `goles_favor`; la tabla de La Nación alcanza sola para `goles` y `empatados`. Si dudás de un gol, dejá el partido sin `goleadores` y avisalo en el resumen (el validador avisa, no frena).
- Liga: cuando se sortee el fixture 2027, cargá todas las fechas que tengan día o ventana publicada, con rival y condición.
  - Si se conoce el orden de rivales pero no las fechas, agregá una nota en el mes en que empieza cada torneo con la lista ("F4 Boca (L), F5 …").
  - El clásico Estudiantes–Gimnasia se juega una vez por semestre: cargalo en los dos clubes con la condición correcta para cada uno.

## Disparadores conocidos
Mantené esta lista al día en cada corrida que cambie algo: sacá los cumplidos y agregá los nuevos que aparezcan. Fechas en hora argentina.

- **12/12/2026** — Final del Clausura 2026 (Estadio Único).
  - Si la gana Boca, Rosario Central, Argentinos Juniors o Independiente Rivadavia, Gimnasia pasa al repechaje de la Copa Libertadores 2027 en lugar de la Sudamericana. En ese caso:
    - Agregá la competición `lib` ("Copa Libertadores") en `gelp` con las fechas de la fase previa (calendario CONMEBOL 2027).
    - Sacá los partidos de la Sudamericana y su entrada de `sin_fecha`. Si queda eliminado en la fase 3 de la Libertadores, pasa a la Sudamericana: anotalo en una nota.
  - Si la gana otro, Gimnasia sigue en la Sudamericana.
  - En los dos casos, borrá la nota de febrero de `gelp` que dice "Puede cambiar a Libertadores".
- **Sorteo del fixture de la LPF 2027** (fecha a anunciar, probablemente diciembre): rivales, orden y localías de los dos clubes. Ver la regla de Liga.
- **Sede y horario de la Recopa** (Estudiantes vs Rosario Central, 10/1/2027; sede candidata: Estadio Único, sin oficializar). Según El Día (3/12/2026), Rosario Central y Seguridad se oponen a jugar el 10/1 en el Único, que podría pasar a Avellaneda u otra cancha; los partidos del 13/1 y el 16/1 se jugarían casi seguro en el Único. Hasta que lo oficialice AFA o lo confirme otro medio grande, no cambies el estadio cargado: https://www.eldia.com/deportes/como-se-jugara-la-recopa-de-campeones-entre-estudiantes-boca-y-rosario-central-deportes_1796343410
- **26/12/2026** — Final del Reducido de la Primera Nacional: el ganador es el equipo 30 de la Liga 2027 (solo sirve si ya está el fixture).
- **10/1/2027** — Resultado de Estudiantes vs Rosario Central (Recopa). Si pierde, su 2º partido es el 13/1; si gana, el 16/1. El rival es Boca (campeón de la Copa Argentina 2026). Cargalo recién con el resultado del 10/1 y actualizá la nota de enero de `edelp`.
- **17/3/2027** — Sorteo de grupos de la Copa Sudamericana: rivales y localías de los 6 partidos de grupo.
- **2/6/2027** — Sorteo de los playoffs de octavos de la Sudamericana.
- **Sorteo de la Copa Argentina 2027** (fecha a anunciar).
