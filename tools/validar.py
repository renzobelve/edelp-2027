#!/usr/bin/env python3
"""Valida los datos de todos los clubes de Mi Club antes de publicar.

Uso: python3 tools/validar.py            (todos los clubes)
     python3 tools/validar.py edelp gelp (solo esos)

Sale con código 1 si hay errores. Las advertencias no bloquean.
"""
import json
import re
import sys
import unicodedata
from difflib import SequenceMatcher
from datetime import date
from pathlib import Path

# validar.py importa generar_club: sin esto Python deja tools/__pycache__/, y GitHub Pages publica todo lo que se commitea.
sys.dont_write_bytecode = True

RAIZ = Path(__file__).resolve().parent.parent
HEX = re.compile(r"^#[0-9a-fA-F]{6}$")
HORA = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
PEN = re.compile(r"^\d{1,2}-\d{1,2}$")
MMDD = re.compile(r"^\d{2}-\d{2}$")
CONDICIONES = {"local", "visitante", "neutral", "a_definir"}
ESTADOS = {"pendiente", "confirmado", "terminado"}
TIPOS_RES = {"victoria", "derrota", "empate"}
EN_CONTRA = "En contra"  # en resultado.goleadores: gol en contra del rival (no suma a ningún jugador del club)
TORNEOS = {"Torneo Apertura", "Torneo Clausura"}
ESTADOS_POS = {"en_carrera", "eliminado", "campeon"}
RONDAS = {"64avos de final", "32avos de final", "16avos de final", "Playoff de octavos", "Octavos de final", "Cuartos de final", "Semifinal", "Final"}
CORTE_PLAYOFFS = 16  # Liga Profesional 2027: los 16 primeros de la tabla de cada torneo van a playoffs
TIPOS_TRAMO = {"oficial", "borrador", "pendiente"}  # oficial y borrador: con fecha (relleno); pendiente: sin días fijados (punteado)
SIN_DEFINIR = re.compile(r"a sortear|a definir|por definir", re.I)


def fecha(s):
    try:
        return date.fromisoformat(s)
    except (TypeError, ValueError):
        return None


def validar_club(slug):
    errores, avisos = [], []
    err = lambda m: errores.append(f"{slug}: {m}")
    av = lambda m: avisos.append(f"{slug}: {m}")
    carpeta = RAIZ / slug
    try:
        club = json.loads((carpeta / "club.json").read_text(encoding="utf-8"))
        fx = json.loads((carpeta / "fixture.json").read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as e:
        return [f"{slug}: no se pudo leer club.json o fixture.json ({e})"], []

    # club.json
    for k in ("nombre", "app", "titulo", "descripcion"):
        if not str(club.get(k, "")).strip():
            err(f"club.json sin '{k}'")
    if not HEX.match(str((club.get("colores") or {}).get("primario", ""))):
        err("club.json: colores.primario tiene que ser #RRGGBB")

    # fixture.json
    anio = fx.get("anio")
    if not isinstance(anio, int):
        err("fixture.json: 'anio' tiene que ser un número")
        anio = None
    if not fecha(fx.get("actualizado")):
        err("fixture.json: 'actualizado' tiene que ser AAAA-MM-DD")

    comps = fx.get("competiciones") or []
    ids = [c.get("id") for c in comps]
    if len(ids) != len(set(ids)):
        err("competiciones: hay ids repetidos")
    for c in comps:
        if not c.get("id") or not c.get("nombre"):
            err(f"competición sin id o nombre: {c}")
        if "color" in c and not HEX.match(str(c["color"])):
            err(f"competición {c.get('id')}: color tiene que ser #RRGGBB")
    ids = set(ids)

    def partido(p, donde, sin_fecha=False):
        tag = f"{donde} {p.get('comp')} {p.get('fecha') or p.get('fecha_texto') or ''} {p.get('rival', '')}".strip()
        if p.get("comp") not in ids:
            err(f"{tag}: competición '{p.get('comp')}' no está en 'competiciones'")
        for k in ("rival", "estadio"):
            if not str(p.get(k, "")).strip():
                err(f"{tag}: falta '{k}'")
        if len(str(p.get("estadio", ""))) > 40:
            av(f"{tag}: estadio largo, puede achicarse mucho en el celular (formato 'Nombre corto, Ciudad')")
        if p.get("condicion") not in CONDICIONES:
            err(f"{tag}: condicion tiene que ser {sorted(CONDICIONES)}")
        est = p.get("estado")
        if est not in ESTADOS:
            err(f"{tag}: estado tiene que ser {sorted(ESTADOS)}")
        if "hora" in p and not HORA.match(str(p["hora"])):
            err(f"{tag}: hora tiene que ser HH:MM")
        ronda = p.get("ronda")
        if not sin_fecha:
            if ronda is None:
                av(f"{tag}: falta 'ronda' (ej. \"Fecha 3\" u \"Octavos de final\")")
            elif not (re.match(r"^Fecha \d+$", str(ronda)) or ronda in RONDAS):
                av(f"{tag}: ronda '{ronda}' no sigue ningún formato conocido")
        if p.get("condicional"):
            err(f"{tag}: no se cargan fases que el club todavía no aseguró ('condicional'); se cargan cuando clasifica")
        if "chance_victoria" in p:
            cv = p["chance_victoria"]
            if not (isinstance(cv, int) and not isinstance(cv, bool) and 0 <= cv <= 100):
                err(f"{tag}: chance_victoria tiene que ser un entero de 0 a 100")
            if p.get("resultado") is not None or sin_fecha:
                av(f"{tag}: tiene chance_victoria pero ya se jugó o no tiene fecha (borrala)")
        if sin_fecha:
            return
        f1 = fecha(p.get("fecha"))
        if not f1:
            err(f"{tag}: fecha inválida (AAAA-MM-DD)")
            return
        if anio and f1.year != anio:
            err(f"{tag}: la fecha no es del año {anio}")
        if p.get("hasta"):
            f2 = fecha(p["hasta"])
            if not f2 or f2 < f1 or (anio and f2.year != anio):
                err(f"{tag}: 'hasta' inválido (tiene que ser del mismo año y no antes que 'fecha')")
        res = p.get("resultado")
        if res is not None:
            gf, gc = res.get("goles_favor"), res.get("goles_contra")
            if not (isinstance(gf, int) and isinstance(gc, int) and gf >= 0 and gc >= 0):
                err(f"{tag}: resultado necesita goles_favor y goles_contra enteros")
            if "penales" in res and not PEN.match(str(res["penales"])):
                err(f"{tag}: penales tiene que ser 'N-N'")
            if "tipo" in res and res["tipo"] not in TIPOS_RES:
                err(f"{tag}: resultado.tipo tiene que ser {sorted(TIPOS_RES)}")
            # goleadores: un nombre por gol del club ("En contra" para los goles en contra del rival); tienen que cerrar con goles_favor
            gol = res.get("goleadores")
            if gol is not None:
                if not (isinstance(gol, list) and all(isinstance(n, str) and n.strip() for n in gol)):
                    err(f"{tag}: resultado.goleadores tiene que ser una lista de nombres (\"{EN_CONTRA}\" para los goles en contra)")
                elif isinstance(gf, int) and len(gol) != gf:
                    err(f"{tag}: resultado.goleadores tiene {len(gol)} nombre(s) y goles_favor es {gf}: tiene que haber uno por gol")
                else:
                    for n in gol:
                        if re.match(r"^[A-ZÁÉÍÓÚÑ]\. ", n):
                            av(f"{tag}: goleador '{n}' abreviado: va nombre y apellido completos")
            elif p.get("comp") == "liga" and re.match(r"^Fecha \d+$", str(ronda or "")) and isinstance(gf, int) and gf > 0:
                av(f"{tag}: falta resultado.goleadores (card Goleador)")
            if est != "terminado":
                err(f"{tag}: tiene resultado pero estado no es 'terminado'")
            if f1 > date.today() and not p.get("ejemplo"):
                err(f"{tag}: tiene resultado pero la fecha todavía no llegó")
        elif est == "terminado":
            err(f"{tag}: estado 'terminado' sin resultado")
        if est in ("confirmado", "terminado"):
            if p.get("hasta"):
                err(f"{tag}: un partido {est} tiene que tener un solo día (sin 'hasta')")
            if SIN_DEFINIR.search(str(p.get("rival", ""))) or SIN_DEFINIR.search(str(p.get("estadio", ""))):
                err(f"{tag}: un partido {est} no puede tener rival o estadio sin definir")
            if p.get("condicion") == "a_definir":
                err(f"{tag}: un partido {est} no puede tener condición a_definir")
        if est == "pendiente" and "hora" in p:
            av(f"{tag}: tiene hora pero sigue pendiente (la hora va solo si está confirmada)")
        if f1 < date.today() and est != "terminado" and not p.get("hasta") and not p.get("alternativo"):
            av(f"{tag}: la fecha ya pasó y no tiene resultado")

    # Datos de ejemplo ("ejemplo": true): sirven para probar el diseño en la app y se borran después.
    ejemplos = sum(1 for k in ("partidos", "sin_fecha", "notas", "posiciones") for x in fx.get(k) or [] if x.get("ejemplo"))
    if ejemplos:
        av(f"hay {ejemplos} dato(s) de ejemplo (\"ejemplo\": true). Son de prueba: borrarlos antes de volver a cargar datos reales")

    vistos = set()
    for p in fx.get("partidos") or []:
        partido(p, "partido")
        clave = (p.get("comp"), p.get("fecha"), p.get("rival"))
        if clave in vistos and not SIN_DEFINIR.search(str(p.get("rival", ""))):
            av(f"partido repetido: {clave}")
        vistos.add(clave)
    for p in fx.get("sin_fecha") or []:
        partido(p, "sin_fecha", sin_fecha=True)
        if not p.get("instancia"):
            av(f"sin_fecha {p.get('comp')}: sin 'instancia'")
    # posiciones: una línea por tabla (pos/de/pts/pj) o por instancia (instancia/estado)
    terminados = {}
    for p in fx.get("partidos") or []:
        if p.get("estado") == "terminado":
            terminados[p.get("comp")] = terminados.get(p.get("comp"), 0) + 1
    entero = lambda v: isinstance(v, int) and not isinstance(v, bool) and v >= 0
    lineas = set()
    for x in fx.get("posiciones") or []:
        tag = f"posiciones {x.get('comp')} {x.get('etiqueta', '')}".strip()
        if x.get("comp") not in ids:
            err(f"{tag}: competición '{x.get('comp')}' no está en 'competiciones'")
        clave = (x.get("comp"), x.get("etiqueta"))
        if clave in lineas:
            err(f"{tag}: línea repetida (misma competición y etiqueta)")
        lineas.add(clave)
        if "etiqueta" in x and not str(x["etiqueta"]).strip():
            err(f"{tag}: etiqueta vacía")
        # detalle: tercer renglón de la línea, con formatos fijos (ver tools/actualizar.md)
        det = x.get("detalle")
        torneo = x.get("comp") == "liga" and x.get("etiqueta") in ("Torneo Apertura", "Torneo Clausura")
        if det is None:
            if x.get("comp") == "liga" and x.get("etiqueta") in ("Torneo Apertura", "Torneo Clausura", "Tabla Anual") and "pos" in x:
                av(f"{tag}: falta 'detalle' (ej. \"Clasificando a los Playoffs\")")
        else:
            det = str(det)
            m_pts = re.match(r"^A (\d+) (punto|puntos) de clasificar a (los Playoffs|Sudamericana)$", det)
            m_copa = re.match(r"^Clasificando a (Libertadores|Sudamericana) (\d{4})$", det)
            conocido = (det in ("Clasificando a los Playoffs", "Campeón", "A la espera de inicio") or m_pts or m_copa
                        or det in ("Igualado con el 16°", "Igualado con el último de Sudamericana")
                        or re.match(r"^(En|Eliminado en) \S", det))
            if not conocido:
                av(f"{tag}: detalle '{det}' no sigue ningún formato conocido")
            if m_pts:
                n = int(m_pts.group(1))
                if n == 0:
                    err(f"{tag}: con 0 puntos de distancia el detalle es 'Igualado con el 16°' o 'Igualado con el último de Sudamericana'")
                elif (n == 1) != (m_pts.group(2) == "punto"):
                    err(f"{tag}: '{det}': es 'A 1 punto' y 'A N puntos'")
            if m_copa and isinstance(fx.get("anio"), int) and int(m_copa.group(2)) != fx["anio"] + 1:
                err(f"{tag}: '{det}': la copa que se clasifica es la de {fx['anio'] + 1}")
            if torneo and entero(x.get("pos")) and (x["pos"] <= CORTE_PLAYOFFS) != (det == "Clasificando a los Playoffs"):
                err(f"{tag}: está {x['pos']}° y el detalle dice '{det}' (a playoffs van los {CORTE_PLAYOFFS} primeros)")
        tabla, inst = "pos" in x, "instancia" in x or "estado" in x
        if tabla and inst:
            err(f"{tag}: lleva 'pos' (tabla) o 'instancia'/'estado' (eliminación directa), no las dos")
            continue
        if not tabla and not inst:
            # "Sin definir": la competición todavía no arrancó para el club.
            sobran = [k for k in ("de", "pts", "pj") if k in x]
            if sobran:
                err(f"{tag}: tiene {sobran} sin 'pos' (una línea 'Sin definir' lleva solo comp y etiqueta)")
            continue
        if tabla:
            for k in ("pos", "de", "pts", "pj"):
                if not entero(x.get(k)):
                    err(f"{tag}: '{k}' tiene que ser un entero mayor o igual a 0")
            if all(entero(x.get(k)) for k in ("pos", "de", "pts", "pj")):
                if not 1 <= x["pos"] <= x["de"]:
                    err(f"{tag}: pos tiene que estar entre 1 y {x['de']}")
                if x["pts"] > 3 * x["pj"]:
                    err(f"{tag}: {x['pts']} puntos en {x['pj']} partidos es imposible")
                if x["pj"] > terminados.get(x.get("comp"), 0):
                    av(f"{tag}: {x['pj']} PJ pero hay {terminados.get(x.get('comp'), 0)} partido(s) terminado(s) cargado(s) en esa competición")
        else:
            if x.get("estado") not in ESTADOS_POS:
                err(f"{tag}: estado tiene que ser {sorted(ESTADOS_POS)}")
            if x.get("estado") != "campeon" and not str(x.get("instancia", "")).strip():
                err(f"{tag}: falta 'instancia'")
    # goleador_torneo (card Goleador): torneo de Liga en curso y goles del goleador del torneo. Los del club salen de
    # resultado.goleadores de los partidos de Liga "Fecha N" (fase regular) desde 'desde'.
    gt = fx.get("goleador_torneo")
    if gt is None:
        if "liga" in ids:
            av("falta 'goleador_torneo' (card Goleador)")
    elif not isinstance(gt, dict):
        err("goleador_torneo tiene que ser un objeto")
    else:
        if gt.get("etiqueta") not in TORNEOS:
            err(f"goleador_torneo: etiqueta tiene que ser {sorted(TORNEOS)}")
        desde = fecha(gt.get("desde"))
        if not desde or (anio and desde.year != anio):
            err(f"goleador_torneo: 'desde' tiene que ser AAAA-MM-DD del año {anio} (primer día del torneo)")
        if "goles" in gt and not entero(gt["goles"]):
            err("goleador_torneo: 'goles' tiene que ser un entero (goles del goleador del torneo)")
        if "empatados" in gt and not (entero(gt["empatados"]) and gt["empatados"] >= 1 and "goles" in gt):
            err("goleador_torneo: 'empatados' (jugadores con esos goles) va con 'goles' y es un entero desde 1")
        if "terminado" in gt and gt["terminado"] is not True:
            err("goleador_torneo: 'terminado' va solo como true (terminó la fase regular)")
        if desde:
            cuenta = {}
            for p in fx.get("partidos") or []:
                if (p.get("comp") == "liga" and re.match(r"^Fecha \d+$", str(p.get("ronda") or "")) and p.get("resultado")
                        and str(p.get("fecha", "")) >= str(gt.get("desde")) and isinstance(p["resultado"].get("goleadores"), list)):
                    for n in p["resultado"]["goleadores"]:
                        if isinstance(n, str) and n != EN_CONTRA:
                            cuenta[n] = cuenta.get(n, 0) + 1
            top = max(cuenta.values(), default=0)
            if entero(gt.get("goles")) and top > gt["goles"]:
                err(f"goleador_torneo: el club tiene un jugador con {top} goles y 'goles' (el goleador del torneo) dice {gt['goles']}")
            elif entero(gt.get("goles")) and top == gt["goles"] > 0:
                del_club = sum(1 for v in cuenta.values() if v == top)
                if del_club > gt.get("empatados", 1):
                    err(f"goleador_torneo: hay {del_club} jugadores del club con {top} goles y 'empatados' dice {gt.get('empatados', 1)}")
    # El mismo jugador escrito de dos formas ("Edwin Cetre" y "Edwuin Cetré") partiría sus goles en dos. Se comparan los nombres
    # con el mismo apellido: casi iguales es una sola persona; "Tomás Palacios" y "Tiago Palacios" son dos.
    plano = lambda n: "".join(c for c in unicodedata.normalize("NFD", n.lower().strip()) if unicodedata.category(c) != "Mn")
    nombres = sorted({n for p in fx.get("partidos") or [] for n in ((p.get("resultado") or {}).get("goleadores") or [])
                      if isinstance(n, str) and n != EN_CONTRA})
    for i, a in enumerate(nombres):
        for b in nombres[i + 1:]:
            pa, pb = plano(a), plano(b)
            if pa.split()[-1:] == pb.split()[-1:] and SequenceMatcher(None, pa, pb).ratio() >= 0.85:
                av(f"goleadores: '{a}' y '{b}' parecen el mismo jugador escrito de dos formas: usá siempre la misma")

    for n in fx.get("notas") or []:
        if not (isinstance(n.get("mes"), int) and 1 <= n["mes"] <= 12):
            err(f"nota con mes inválido: {n}")
        if n.get("comp") and n["comp"] not in ids:
            err(f"nota con competición desconocida: {n.get('comp')}")
        if not str(n.get("texto", "")).strip():
            err(f"nota sin texto (mes {n.get('mes')})")
    # temporada (mapa del año): una línea por competición; "tramos": [] = competición sin fecha ("Copa Argentina · sin fecha")
    for l in fx.get("temporada") or []:
        if l.get("comp") not in ids:
            err(f"temporada: competición desconocida '{l.get('comp')}'")
        if not isinstance(l.get("tramos"), list):
            err(f"temporada {l.get('comp')}: falta 'tramos' (una competición sin fecha va con \"tramos\": [])")
            continue
        for t in l["tramos"]:
            if t.get("tipo") == "condicional":
                err(f"temporada {l.get('comp')}: no se cargan fases que el club todavía no aseguró (tramo 'condicional'); se cargan cuando clasifica")
                continue
            if t.get("tipo") == "sin_fecha":
                err(f"temporada {l.get('comp')}: una competición sin fecha va con \"tramos\": [] (el tipo 'sin_fecha' ya no se usa)")
                continue
            if "cond" in t:
                av(f"temporada {l.get('comp')}: 'cond' ya no se usa en los tramos (borralo)")
            if len(str(t.get("etiqueta", ""))) > 12:
                av(f"temporada {l.get('comp')}: etiqueta '{t['etiqueta']}' larga: va un nombre corto (Apertura, Clausura, Grupos) o ninguna (se ven las fechas)")
            if not (MMDD.match(str(t.get("desde", ""))) and MMDD.match(str(t.get("hasta", "")))):
                err(f"temporada {l.get('comp')}: tramo con desde/hasta que no es MM-DD: {t}")
            elif anio and (fecha(f"{anio}-{t['desde']}") is None or fecha(f"{anio}-{t['hasta']}") is None):
                err(f"temporada {l.get('comp')}: tramo con fecha imposible: {t}")
            elif t["hasta"] < t["desde"]:
                err(f"temporada {l.get('comp')}: tramo con hasta antes que desde: {t}")
            if t.get("tipo") not in TIPOS_TRAMO:
                err(f"temporada {l.get('comp')}: tipo de tramo '{t.get('tipo')}' desconocido")
    return errores, avisos


# Contador de aperturas: experimento hasta el 28/2/2027 (ver "Contador de aperturas" en el README). Lo que no puede cambiar:
# el sitio, la versión fija del script y su hash, las rutas, la clave y el cálculo de la marca semanal, y que vaya sin sesión.
MARCAS_CONTADOR = (
    'data-goatcounter="https://miclub.goatcounter.com/count"',
    'src="https://gc.zgo.at/count.v5.js"',
    'integrity="sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ"',
    "'/app'", "'/web'", "'/app/semana-'", "'mi-club-semana:'", "(d.getDay()+6)%7", "'&ns=true'",
)


def revisar_plantilla(slugs):
    """Avisos, no errores: la tarea diaria corre este validador y no puede tocar la plantilla ni las páginas."""
    try:
        from generar_club import pagina
        plantilla = (RAIZ / "tools" / "plantilla-club.html").read_text(encoding="utf-8")
    except Exception as e:
        return [f"no se pudo revisar tools/plantilla-club.html ({e})"]
    avisos = [f"tools/plantilla-club.html: falta {m} del contador de aperturas (no cambiarlo antes del 28/2/2027)"
              for m in MARCAS_CONTADOR if m not in plantilla]
    if not -1 < plantilla.find("window.goatcounter=") < plantilla.find("data-goatcounter="):
        avisos.append("tools/plantilla-club.html: la configuración del contador (window.goatcounter) tiene que ir antes del script de GoatCounter")
    for s in slugs:
        try:
            club = json.loads((RAIZ / s / "club.json").read_text(encoding="utf-8"))
            if (RAIZ / s / "index.html").read_text(encoding="utf-8") != pagina(club):
                avisos.append(f"{s}/index.html no coincide con tools/plantilla-club.html (correr python3 tools/generar_club.py {s})")
        except Exception as e:
            avisos.append(f"{s}/index.html: no se pudo comparar con la plantilla ({e!r})")
    return avisos


def main(args):
    slugs = args or sorted(p.parent.name for p in RAIZ.glob("*/club.json"))
    errores, avisos = [], []
    for s in slugs:
        e, a = validar_club(s)
        errores += e
        avisos += a
    # clubes.json tiene que listar todos los clubes
    try:
        listados = {c["slug"] for c in json.loads((RAIZ / "clubes.json").read_text(encoding="utf-8"))}
        faltan = {p.parent.name for p in RAIZ.glob("*/club.json")} - listados
        if faltan:
            errores.append(f"clubes.json no lista: {sorted(faltan)} (correr tools/generar_club.py)")
    except (OSError, json.JSONDecodeError, KeyError) as e:
        errores.append(f"clubes.json ilegible ({e})")
    avisos += revisar_plantilla(slugs)
    for a in avisos:
        print("AVISO  ", a)
    for e in errores:
        print("ERROR  ", e)
    print(f"{len(slugs)} club(es) revisados: {len(errores)} error(es), {len(avisos)} aviso(s).")
    return 1 if errores else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
