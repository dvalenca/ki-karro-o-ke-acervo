#!/usr/bin/env python3
"""Gera o seed de fichas reais (parodies/<slug>/metadata.json) a partir do
JSON intermediário de importação. As fichas geradas passam por revisão manual
de Daniel antes de entrarem no catálogo definitivo.

Uso:
    python3 scripts/import-docx/make_seed.py import/catalogo-2019.json
"""

import json
import sys
from pathlib import Path

# anchor no DOCX → dados da ficha
SEED = {
    "AQUARELA": {
        "slug": "magrela",
        "title": "Magrela",
        "authors": "Bernardo Valença",
        "themes": ["chuva"],
        "description": "Paródia de Aquarela: andar de bicicleta e se molhar na cidade.",
        "lyricsStatus": "complete",
    },
    "AQUARELA - versão 2": {
        "slug": "magrela-versao-2",
        "title": "Magrela — versão 2",
        "authors": "Toquinho, Bernardo Valença, Fabi Tubino e Daniel Valença",
        "themes": ["chuva"],
        "description": "Segunda versão da paródia de Aquarela, com letra atualizada.",
        "lyricsStatus": "complete",
    },
    "BELLA CIAO (Não Leve a Mal)": {
        "slug": "nao-leve-a-mal",
        "title": "Não Leve a Mal",
        "originalTitle": "Bella Ciao",
        "authors": "Composição coletiva — GT Ciclopreto: Anderson Vieira, Barbara Barbosa, Thuanne Teixeira e Yanca Lima",
        "themes": ["motorista", "segurança"],
        "description": "Paródia de Bella Ciao sobre finos e quedas no trânsito.",
        "lyricsStatus": "complete",
        "strip_lines": [
            "Composição coletiva através do GT Ciclopreto: Anderson Vieira, Barbara Barbosa, Thuanne Teixeira e Yanca Lima"
        ],
    },
    "ANNA JULIA": {
        "slug": "anna-julia",
        "title": "Anna Julia",
        "authors": None,
        "themes": ["infraestrutura", "ciclovia"],
        "description": "Paródia de Anna Júlia: pedalar na rua e reconquistar a ciclovia.",
        "lyricsStatus": "complete",
    },
    "AGALOPADO": {
        "slug": "atropelado",
        "title": "Atropelado",
        "authors": "Daniel Valença e Gaia Lourenço",
        "themes": ["motorista"],
        "description": "Paródia de Agalopado: a batalha de pedalar entre os carros.",
        "lyricsStatus": "complete",
    },
    "APESAR DE VOCÊ - Lado A": {
        "slug": "apesar-de-voce-lado-a",
        "title": "Apesar de Você — Lado A",
        "authors": "André Valença",
        "themes": ["cidade", "motorista"],
        "description": "Paródia de Apesar de Você, lado A.",
        "lyricsStatus": "complete",
    },
    "APESAR DE VOCÊ - Lado B": {
        "slug": "apesar-de-voce-lado-b",
        "title": "Apesar de Você — Lado B",
        "authors": "Bernardo Valença",
        "themes": ["cidade", "pedestre"],
        "description": "Paródia de Apesar de Você, lado B — versão alternativa (ficha independente).",
        "lyricsStatus": "complete",
    },
    "ASA BRANCA": {
        "slug": "asa-branca",
        "title": "Asa Branca",
        "authors": "Bernardo Valença",
        "themes": ["motorista"],
        "description": "Paródia de Asa Branca (letra incompleta no catálogo histórico).",
        "lyricsStatus": "incomplete",
    },
}

SECTIONS = {
    "synchronized": "synchronized",
    "unsynchronized": "unsynchronized",
    "duplicate": "duplicate",
    "incomplete": "incomplete",
}


def make_asset(url: str, links_map: dict | None = None) -> dict:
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
    return {
        "type": "reference_video",
        "provider": "youtube",
        "title": "Música de referência (YouTube)",
        "url": url,
        "allowPlayback": True,
        "allowDownload": False,
        "rightsStatus": "cleared",
        "notes": "Link público do catálogo histórico (YouTube).",
    }


def main(import_path: str) -> None:
    data = json.loads(Path(import_path).read_text())
    entries = {}
    for section in data["sections"]:
        for e in section["entries"]:
            entries[e["anchor"]] = (section["status"], e)

    root = Path(__file__).resolve().parent.parent.parent
    out_dir = root / "parodies"
    links_map_path = root / "import" / "links-referencia.json"
    links_map = (
        json.loads(links_map_path.read_text()).get("links", {})
        if links_map_path.is_file()
        else {}
    )

    for anchor, spec in SEED.items():
        status, src = entries[anchor]
        lyrics = src["lyrics"] or ""
        for line in spec.get("strip_lines", []):
            lyrics = "\n".join(
                l for l in lyrics.splitlines() if l.strip() != line
            )

        assets = [
            make_asset(link["url"], links_map) for link in src.get("links", [])
        ]
        original = spec.get("originalTitle") or anchor.split(" - ")[0].strip()
        meta = {
            "catalogId": spec["slug"],
            "title": spec["title"],
            "slug": spec["slug"],
            "originalTitle": original,
            "originalArtist": None,
            "authors": spec["authors"],
            "lyrics": lyrics.strip() or None,
            "description": spec["description"],
            "themes": spec["themes"],
            "lyricsStatus": spec["lyricsStatus"],
            "catalogSource": {"section": SECTIONS[status]},
            "assets": assets,
        }
        meta = {k: v for k, v in meta.items() if v is not None}

        target = out_dir / spec["slug"] / "metadata.json"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(
            json.dumps(meta, ensure_ascii=False, indent=2) + "\n"
        )
        print(f"OK {target.relative_to(root)}")

    print(f"\n{len(SEED)} fichas geradas em parodies/")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(1)
    main(sys.argv[1])
