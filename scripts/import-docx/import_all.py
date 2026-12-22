#!/usr/bin/env python3
"""Gera fichas individuais em parodies/<slug>/metadata.json a partir do JSON
intermediário do catálogo histórico (import/catalogo-2019.json).

Respeita as fichas já existentes (seed revisado) e cria as demais com slugs
estáveis. A letra de cada música fica na própria ficha (um arquivo JSON por
paródia), individualizada a partir do DOCX.

Uso:
    python3 scripts/import-docx/import_all.py import/catalogo-2019.json
    python3 scripts/import-docx/import_all.py import/catalogo-2019.json --force
"""

import argparse
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
PARODIES_DIR = ROOT / "parodies"

# Âncoras do DOCX que já correspondem ao seed revisado (curadoria manual).
SEED_BY_ANCHOR = {
    "AQUARELA": "magrela",
    "AQUARELA - versão 2": "magrela-versao-2",
    "BELLA CIAO (Não Leve a Mal)": "nao-leve-a-mal",
    "ANNA JULIA": "anna-julia",
    "AGALOPADO": "atropelado",
    "APESAR DE VOCÊ - Lado A": "apesar-de-voce-lado-a",
    "APESAR DE VOCÊ - Lado B": "apesar-de-voce-lado-b",
    "ASA BRANCA": "asa-branca",
}

SECTION_STATUS = {
    "synchronized": "synchronized",
    "unsynchronized": "unsynchronized",
    "duplicate": "duplicate",
    "incomplete": "incomplete",
}

SMALL_WORDS = {
    "a", "as", "o", "os", "de", "da", "das", "do", "dos", "e", "em",
    "no", "na", "nos", "nas", "um", "uma", "para", "pra", "com", "sem",
    "que", "se", "ou", "por", "ao", "aos", "à", "às", "pelo", "pela",
}

THEME_KEYWORDS = {
    "ciclovia": ("ciclovia", "ciclo faixa", "ciclofaixa"),
    "ciclofaixa": ("ciclofaixa", "ciclo faixa"),
    "motorista": ("motorista", "carro", "buzina", "engarrafamento", "trânsito", "transito", "ipva", "buzinar"),
    "chuva": ("chuva", "chover", "molhar", "alagar", "dilúvio", "diluvio", "nuvem"),
    "infraestrutura": ("calçada", "calcada", "asfalto", "buraco", "semáforo", "semaforo", "placa", "sinalização", "sinalizacao"),
    "segurança": ("atropel", "acidente", "perigo", "seguro", "segura", "sinistro", "morte", "morrer", "medo"),
    "cidade": ("cidade", "rua", "avenida", "bairro", "recife", "olinda", "metropolitana"),
    "pedestre": ("pedestre", "andando a pé", "andando a pe", "caminhar", "calçada", "calcada"),
}


def strip_accents(text: str) -> str:
    normalized = unicodedata.normalize("NFD", text)
    return "".join(ch for ch in normalized if unicodedata.category(ch) != "Mn")


def slugify(text: str) -> str:
    base = strip_accents(text).lower()
    base = re.sub(r"[^a-z0-9]+", "-", base).strip("-")
    return re.sub(r"-{2,}", "-", base)


TITLE_WORD_RE = re.compile(r"[^\W\d_]+(?:['’][^\W\d_]+)?")


def smart_title(text: str) -> str:
    """Converte títulos em CAIXA ALTA para Capitalização legível."""
    if not text or text != text.upper():
        return text

    out = []
    pos = 0
    at_segment_start = True
    for match in TITLE_WORD_RE.finditer(text):
        sep = text[pos : match.start()]
        out.append(sep)
        if "(" in sep:
            at_segment_start = True
        raw = match.group(0)
        lower = raw.lower()
        if not at_segment_start and lower in SMALL_WORDS:
            out.append(lower)
        else:
            out.append(raw[:1].upper() + raw[1:].lower())
        at_segment_start = False
        pos = match.end()
    out.append(text[pos:])
    return "".join(out)


def base_original_title(anchor: str) -> str:
    original = re.sub(r"\s+-\s+(?:versão|versao)\s+\w+\s*$", "", anchor, flags=re.I)
    original = re.sub(r"\s+-\s+Lado\s+[AB]\s*$", "", original, flags=re.I)
    return original.strip()


def infer_themes(title: str, lyrics: str) -> list[str]:
    haystack = strip_accents(f"{title}\n{lyrics}").lower()
    themes = []
    for theme, keywords in THEME_KEYWORDS.items():
        if any(strip_accents(k).lower() in haystack for k in keywords):
            # ciclovia e ciclofaixa são relacionados; evita duplicar os dois
            if theme == "ciclovia" and "ciclofaixa" in themes:
                continue
            if theme == "ciclofaixa" and "ciclovia" in themes:
                continue
            themes.append(theme)
    return themes


def make_asset(link: dict, links_map: dict | None = None) -> dict:
    url = link["url"]
    mapped = (links_map or {}).get(url)
    if mapped:
        asset = {
            "type": mapped.get("type", "other"),
            "provider": "youtube",
            "title": mapped.get("title", "Link relacionado (YouTube)"),
            "url": url,
            "allowPlayback": bool(mapped.get("allowPlayback", True)),
            "allowDownload": False,
            "rightsStatus": "cleared",
        }
        if mapped.get("notes"):
            asset["notes"] = mapped["notes"]
        return asset
    label = (link.get("label") or "").strip().lower()
    is_sem_karaoke = label.startswith("sem karaoke")
    return {
        "type": "other" if is_sem_karaoke else "reference_video",
        "provider": "youtube",
        "title": "Link relacionado (YouTube)" if is_sem_karaoke else "Música de referência (YouTube)",
        "url": url,
        "allowPlayback": not is_sem_karaoke,
        "allowDownload": False,
        "rightsStatus": "cleared",
        "notes": "Link público do catálogo histórico (YouTube).",
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("import_json", type=Path)
    parser.add_argument(
        "--force",
        action="store_true",
        help="sobrescreve as fichas geradas automaticamente (não toca nas do seed)",
    )
    args = parser.parse_args()

    data = json.loads(args.import_json.read_text())
    links_map_path = ROOT / "import" / "links-referencia.json"
    links_map = (
        json.loads(links_map_path.read_text()).get("links", {})
        if links_map_path.is_file()
        else {}
    )
    generated = 0
    skipped_existing = 0
    skipped_seed = 0
    # Colisões são resolvidas de forma determinística entre as fichas
    # processadas; não usamos diretórios órfãos existentes no cálculo.
    used_slugs = set(SEED_BY_ANCHOR.values())

    for section in data["sections"]:
        status = SECTION_STATUS.get(section.get("status"), "unsynchronized")
        for source in section.get("entries", []):
            anchor = source["anchor"]
            if anchor in SEED_BY_ANCHOR:
                skipped_seed += 1
                continue

            raw_title = source.get("parodyTitle") or anchor
            base_title = smart_title(raw_title)
            variant = re.match(
                r"^(.*?)\s+-\s+(versão\s+\w+|Lado\s+[AB])\s*$",
                raw_title,
                re.IGNORECASE,
            )
            if variant:
                base_title = smart_title(variant.group(1))
                suffix = variant.group(2)
                title = f"{base_title} — {suffix}"
            else:
                title = base_title
            base = slugify(title) or slugify(anchor) or "parodia"
            base = re.sub(r"^-+|-+$", "", base) or "parodia"
            if len(base) < 3:
                # Títulos de uma letra (ex.: "É") ganham slug legível com a
                # música original: /p/e-me-de-motivos.
                base = slugify(f"{title} {base_original_title(anchor)}") or base
            slug = base
            n = 2
            while slug in used_slugs:
                slug = f"{base}-{n}"
                n += 1
            used_slugs.add(slug)

            target = PARODIES_DIR / slug / "metadata.json"
            if target.exists() and not args.force:
                skipped_existing += 1
                continue

            lyrics = (source.get("lyrics") or "").strip()
            notes = source.get("reviewNotes") or []
            has_issue = bool(notes) or "??" in anchor or "??" in raw_title or not lyrics
            lyrics_status = "incomplete" if status == "incomplete" or not lyrics else (
                "under_review" if has_issue else "complete"
            )

            original = base_original_title(anchor)
            meta = {
                "catalogId": slug,
                "title": title,
                "slug": slug,
                "originalTitle": original,
                "authors": source.get("authors"),
                "lyrics": lyrics or None,
                "themes": infer_themes(title, lyrics),
                "lyricsStatus": lyrics_status,
                "catalogSource": {"section": status},
                "assets": [
                    make_asset(link, links_map) for link in source.get("links", [])
                ],
            }
            meta = {k: v for k, v in meta.items() if v is not None}

            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
            generated += 1

    print(
        f"OK: {generated} fichas geradas; {skipped_seed} do seed preservadas; "
        f"{skipped_existing} já existiam."
    )


if __name__ == "__main__":
    main()
