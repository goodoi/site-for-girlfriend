"""Prepara os capítulos ativos em pacotes locais, sem gravar nos originais."""
import hashlib
import json
import re
import uuid
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageCms, ImageOps

ROOT = Path(__file__).resolve().parents[1]
LOCAL = ROOT / ".album-local"
DOCS = ROOT / "docs"
SOURCE = ROOT / "fotos-privadas"
NS = uuid.UUID("dad2922e-d281-4740-a544-fb0651dcdebc")
POEM_CHAPTERS = {"prologo": "## 2. Prólogo", "2023": "## 3. Dezembro de 2023", "2024": "## 4. 2024",
            "2025": "## 5. 2025", "2026": "## 6. 2026",
            "detalhes": "## 8. Os pequenos detalhes", "sonhos": "## 10. O futuro que imaginamos"}
CHAPTERS = (*POEM_CHAPTERS, "trilha-sonora")
SOURCES = {**POEM_CHAPTERS, "memorias": "## 7. Memórias especiais", "dicionario": "## 9. Nosso pequeno dicionário"}


def poems(section):
    text = (DOCS / "POEMAS.md").read_text(encoding="utf-8-sig")
    chapter = text.split(SOURCES[section], 1)[1].split("\n## ", 1)[0]
    matches = re.findall(r"^### (?:Poema(?: \d+)? — )?([^\n]+)\n\n(.*?)\n\n\*\*", chapter, re.M | re.S)
    return {title: "\n".join(line.rstrip() for line in body.splitlines()) for title, body in matches}


def prepare_photo(section, item):
    filename = item["file"]
    folder = ROOT / "referencias" if section == "sonhos" else SOURCE
    source = folder / section / filename
    digest = hashlib.sha256(source.read_bytes()).digest()
    with Image.open(source) as original:
        if original.format not in {"JPEG", "WEBP", "PNG"}:
            raise ValueError(f"Formato inesperado: {filename}")
        mode = "RGBA" if section == "sonhos" and "A" in original.getbands() else "RGB"
        image = ImageOps.exif_transpose(original).convert(mode)
        if item.get("turn_left"):
            image = image.transpose(Image.Transpose.ROTATE_90)
        if profile := original.info.get("icc_profile"):
            image = ImageCms.profileToProfile(image, ImageCms.ImageCmsProfile(BytesIO(profile)),
                                             ImageCms.createProfile("sRGB"), outputMode=mode)
        image.info.clear()
        result = {"photo_width": image.width, "photo_height": image.height}
        for key, limit, quality in [("preview_path", 760, 83), ("photo_path", 1680, 87)]:
            copy = image.copy()
            copy.thumbnail((limit, limit), Image.Resampling.LANCZOS)
            stream = BytesIO()
            copy.save(stream, "WEBP", quality=quality, method=5)
            blob = stream.getvalue()
            name = f"{section}/{uuid.uuid5(NS, filename)}-{hashlib.sha256(blob).hexdigest()[:12]}.webp"
            output = LOCAL / section / "objetos" / name
            output.parent.mkdir(parents=True, exist_ok=True)
            output.write_bytes(blob)
            with Image.open(output) as check:
                check.load()
                if check.size != copy.size or check.getexif() or len(blob) > 4194304:
                    raise ValueError(f"Cópia inválida: {filename}")
            result[key] = name
    if hashlib.sha256(source.read_bytes()).digest() != digest:
        raise ValueError(f"Original alterado: {filename}")
    return result


def dream_notes(layout):
    history = (DOCS / "HISTORIA.md").read_text(encoding="utf-8-sig")
    section = history.split("## 11. Sonhos compartilhados", 1)[1].split("\n## ", 1)[0]
    notes = dict(re.findall(r"^### (.+)\n\n([^\n]+)", section, re.M))
    if ([item["kind"] for item in layout] != ["apartment", "farm", "booties", "destination", "destination", "studio", "poem"]
            or [item["title"] for item in layout if item["kind"] not in ("destination", "poem")] != list(notes)):
        raise ValueError("Confira os quatro sonhos e a ordem das ilustrações com HISTORIA.md.")
    for item in layout[:-1]:
        if not item.get("alt") or not re.fullmatch(r"[a-z-]+\.(png|webp)", item.get("file", "")):
            raise ValueError("Confira a aquarela e sua descrição no roteiro.")
    return notes


def prepare_chapter(section, layout):
    files = [item["file"] for item in layout if "file" in item]
    if section.isdigit():
        inventory = (DOCS / "FOTOGRAFIAS.md").read_text(encoding="utf-8-sig").split(f"### fotos-privadas/{section}/", 1)[1].split("###", 1)[0]
        listed = re.findall(r"^- (\S+)", inventory, re.M)
        originals = sorted(p.name for p in (SOURCE / section).iterdir() if p.is_file())
        if files != listed or sorted(listed) != originals:
            raise ValueError(f"{section}: inventário divergente de FOTOGRAFIAS.md.")
    elif files and section != "sonhos":
        raise ValueError(f"{section}: não há fotografias previstas para esta seção.")
    if section == "trilha-sonora":
        if len(layout) != 4 or len({i["key"] for i in layout}) != len(layout):
            raise ValueError("Confira as quatro faixas e seus identificadores.")
        for item in layout:
            if item["kind"] != "track" or not item.get("title") or not item.get("body"):
                raise ValueError("Cada faixa precisa de título e artista.")
            if "track_url" in item and not re.fullmatch(r"https://www\.youtube\.com/watch\?v=[\w-]{11}", item["track_url"], re.ASCII):
                raise ValueError("Confira o endereço do vídeo oficial no YouTube.")
    approved = poems(section) if section in POEM_CHAPTERS else {}
    notes = dream_notes(layout) if section == "sonhos" else {}
    selected = [i["title"] for i in layout if i["kind"] == "poem" and "source" not in i]
    if list(approved) != selected:
        raise ValueError(f"{section}: conferir poemas e ordem de leitura.")
    rows = []
    for position, item in enumerate(layout, 1):
        kind = item["kind"]
        key = item.get("key") or item.get("file") or item["title"]
        row = dict(id=str(uuid.uuid5(NS, f"{section}/{kind}/{key}")), section=section, position=position,
                   kind=kind, title=item.get("title"), body=notes.get(item.get("title"), item.get("body")), photo_path=None,
                   preview_path=None, photo_alt=None, photo_width=None, photo_height=None, track_url=item.get("track_url"))
        if "file" in item:
            row.update(prepare_photo(section, item), photo_alt=item["alt"])
        elif kind == "poem":
            row["body"] = poems(item["source"])[key] if "source" in item else approved[key]
        rows.append(row)
    payload = json.dumps(rows, ensure_ascii=False, indent=2)
    columns = ", ".join(rows[0])
    updates = ", ".join(f"{k}=excluded.{k}" for k in rows[0] if k != "id")
    escaped = payload.replace("'", "''")
    sql = f"begin;\nset local standard_conforming_strings=on;\ninsert into public.album_entries ({columns})\nselect {columns} from jsonb_populate_recordset(null::public.album_entries, '{escaped}'::jsonb)\non conflict (id) do update set {updates};\ncommit;\n"
    directory = LOCAL / section
    directory.mkdir(parents=True, exist_ok=True)
    for name, data in [("entradas.json", payload), ("importar.sql", sql)]:
        temp = directory / (name + ".tmp")
        temp.write_text(data, encoding="utf-8")
        temp.replace(directory / name)
    print(f"{section}: {len(files)} imagens, {sum(row['kind'] == 'poem' for row in rows)} poema(s), {len(rows)} entradas.")


def prepare_letter():
    source = DOCS / "CARTA.txt"
    if not source.exists():
        return
    text = source.read_text(encoding="utf-8-sig")
    if not text.strip():
        raise ValueError("O arquivo da carta está vazio.")
    prepare_chapter("carta", [{"kind": "letter", "key": "final", "body": text}])


def prepare():
    chapters = json.loads((DOCS / "roteiro-album.json").read_text(encoding="utf-8-sig"))
    for section in CHAPTERS:
        prepare_chapter(section, chapters[section])
    prepare_letter()


if __name__ == "__main__":
    prepare()

