#!/usr/bin/env python3
"""Genera los archivos de un club de Mi Club a partir de su club.json y su escudo.

Uso:  python3 tools/generar_club.py <carpeta-del-club>     (ej.: edelp)

Lee   <club>/club.json y <club>/escudo-fuente.png (PNG del escudo, ideal con fondo transparente)
Crea  <club>/index.html, <club>/manifest.webmanifest y <club>/icons/*
y actualiza clubes.json (la lista de la portada) con todos los clubes del repo.
Requiere Pillow (pip install pillow).
"""
import html, json, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
OBLIGATORIOS = ["nombre", "app", "titulo", "descripcion", "colores"]


def iconos(fuente: Path, destino: Path) -> None:
    from PIL import Image  # acá y no arriba: validar.py importa pagina() sin necesitar Pillow
    src = Image.open(fuente).convert("RGBA")
    crest = src.crop(src.getbbox() or (0, 0, src.width, src.height))
    destino.mkdir(exist_ok=True)

    def cuadrado(lado: int, frac: float) -> Image.Image:
        fondo = Image.new("RGBA", (lado, lado), (255, 255, 255, 255))
        alto = int(lado * frac)
        ancho = max(1, int(crest.width * alto / crest.height))
        if ancho > lado * frac:  # escudos más anchos que altos
            ancho = int(lado * frac)
            alto = max(1, int(crest.height * ancho / crest.width))
        c = crest.resize((ancho, alto), Image.LANCZOS)
        fondo.alpha_composite(c, ((lado - ancho) // 2, (lado - alto) // 2))
        return fondo.convert("RGB")

    for lado, nombre, frac in [(180, "apple-touch-icon.png", .82), (192, "icon-192.png", .82),
                               (512, "icon-512.png", .82), (512, "icon-maskable-512.png", .64),
                               (64, "favicon-64.png", .9)]:
        cuadrado(lado, frac).save(destino / nombre, optimize=True)
    alto = 240
    crest.resize((max(1, round(crest.width * alto / crest.height)), alto), Image.LANCZOS).save(destino / "escudo.png", optimize=True)


def pagina(club: dict) -> str:
    """index.html de un club a partir de la plantilla. validar.py la usa para avisar si una página quedó desfasada."""
    plantilla = (RAIZ / "tools" / "plantilla-club.html").read_text(encoding="utf-8")
    return (plantilla.replace("{{app}}", html.escape(club["app"]))
                     .replace("{{descripcion}}", html.escape(club["descripcion"])))


def generar(slug: str) -> None:
    carpeta = RAIZ / slug
    club = json.loads((carpeta / "club.json").read_text(encoding="utf-8"))
    faltan = [k for k in OBLIGATORIOS if not club.get(k)]
    if faltan:
        sys.exit(f"Faltan datos en {slug}/club.json: {', '.join(faltan)}")

    fuente = carpeta / "escudo-fuente.png"
    if fuente.exists():
        iconos(fuente, carpeta / "icons")
    elif not (carpeta / "icons" / "escudo.png").exists():
        sys.exit(f"Falta el escudo: {slug}/escudo-fuente.png")

    (carpeta / "index.html").write_text(pagina(club), encoding="utf-8")

    manifest = {
        "name": club["app"], "short_name": club["app"], "description": club["descripcion"],
        "lang": "es-AR", "start_url": "./", "scope": "./", "display": "standalone",
        "background_color": "#ffffff", "theme_color": "#ffffff",
        "icons": [
            {"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png"},
            {"src": "icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        ],
    }
    (carpeta / "manifest.webmanifest").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def actualizar_portada() -> list:
    clubes = []
    for cj in sorted(RAIZ.glob("*/club.json")):
        c = json.loads(cj.read_text(encoding="utf-8"))
        clubes.append({"slug": cj.parent.name, "nombre": c.get("nombre", cj.parent.name), "app": c.get("app", "")})
    clubes.sort(key=lambda c: c["nombre"])
    (RAIZ / "clubes.json").write_text(json.dumps(clubes, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return clubes


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    generar(sys.argv[1].strip("/"))
    print("Clubes en la portada:", ", ".join(c["slug"] for c in actualizar_portada()))
