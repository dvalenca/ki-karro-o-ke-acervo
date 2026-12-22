#!/usr/bin/env python3
"""Converte o catálogo histórico (DOCX) em JSON intermediário para revisão humana.

Uso:
    python3 scripts/import-docx/parse_catalogo.py \
        "Catálogo - 2019. 08.12 - Ki Karro-o-kê_ - O Karaokê de paródias da Ameciclo.docx" \
        import/catalogo-2019.json

Regras:
- Âncoras = parágrafos Heading 1; seções = títulos que começam com "MÚSICAS".
- Extrai links do YouTube (com rótulo quando a linha anterior indica "karaoke",
  "instrumental" ou "versão playback"), autoria entre parênteses e letra.
- Título da paródia: linha em CAIXA ALTA curta dentro do bloco (ex.: "ATROPELADO");
  quando não há, assume o próprio nome da âncora (ex.: "ANNA JULIA").
- Tudo sai com needsReview=true: nenhuma ficha é gerada sem revisão humana.
"""

import json
import re
import sys
from pathlib import Path

YOUTUBE_RE = re.compile(
    r"https?://(?:www\.)?(?:youtube\.com/watch\?v=[\w-]+"
    r"|youtube\.com/results\?[^\s]+"
    r"|youtu\.be/[\w-]+)"
)
AUTHOR_RE = re.compile(r"^\((.*)\)$")
ALL_CAPS_RE = re.compile(r"^[A-ZÀ-Ü0-9][A-ZÀ-Ü0-9 .,'’!?/&—-]*$")
LABEL_HINT_RE = re.compile(r"karaoke|instrumental|playback", re.IGNORECASE)
SECTION_RE = re.compile(r"^MÚSICAS")
FILL_BLANK_RE = re.compile(r"_{3,}")
UNKNOWN_RE = re.compile(r"\?{2,}")


def clean_heading(text: str) -> str:
    return text.strip()


def parse_author(text: str):
    """Autoria pode vir em linha própria "(...)" ou junto ao título "(...)".

    Retorna (resto_sem_autor, autor).
    """
    line = AUTHOR_RE.match(text.strip())
    if line:
        return "", line.group(1).strip()
    m = re.search(r"\(([^()]+)\)\s*$", text.strip())
    if m and len(m.group(1)) < 80:
        return text[: m.start()].strip(), m.group(1).strip()
    return text, None


def split_links(lines):
    """Separa linhas com URL de linhas de texto; guarda rótulo quando aplicável."""
    links = []
    rest = []
    i = 0
    while i < len(lines):
        text = lines[i].strip()
        if YOUTUBE_RE.search(text):
            label = None
            prev = lines[i - 1].strip() if i > 0 else ""
            if prev and LABEL_HINT_RE.search(prev) and len(prev) <= 40:
                label = prev
                if rest and rest[-1].strip() == prev:
                    rest.pop()
            links.append({"label": label, "url": YOUTUBE_RE.search(text).group(0)})
        else:
            rest.append(text)
        i += 1
    return links, rest


def classify_section(header: str) -> str:
    if "DUPLICATAS" in header:
        return "duplicate"
    if "INCOMPLETAS" in header:
        return "incomplete"
    if "NÃO SINCRONIZADAS" in header:
        return "unsynchronized"
    return "synchronized"


def main(docx_path: str, out_path: str) -> None:
    import docx

    doc = docx.Document(docx_path)
    paragraphs = [p.text for p in doc.paragraphs]

    # Âncoras (Heading 1) em ordem, marcando seções
    headings = []
    for i, p in enumerate(doc.paragraphs):
        if p.style.name.startswith("Heading") and p.text.strip():
            headings.append((i, clean_heading(p.text)))

    sections = [{"name": "MÚSICAS SINCRONIZADAS", "entries": [], "start": 0}]
    current = sections[0]
    for i, title in headings:
        if SECTION_RE.match(title):
            current = {"name": title, "entries": [], "start": i}
            sections.append(current)
        elif current is not None:
            current["entries"].append({"anchor": title, "start": i})

    # Monta a lista linear de âncoras (com limites de bloco)
    anchors = [(e["anchor"], e["start"]) for s in sections for e in s["entries"]]
    bounds = {start: next_start for (_, start), (_, next_start) in zip(anchors, anchors[1:])}
    if anchors:
        bounds[anchors[-1][1]] = len(paragraphs)

    for section in sections:
        for entry in section["entries"]:
            start = entry["start"] + 1
            end = bounds[entry["start"]]
            block = [t for t in paragraphs[start:end] if t.strip()]
            if not block:
                continue

            links, rest = split_links(block)

            author = None
            parody_title = None
            lyrics_lines = []
            for text in rest:
                text = text.replace("\u00a0", " ").strip()
                if not text:
                    continue
                if author is None:
                    text_no_author, author = parse_author(text)
                    text = text_no_author
                if not text:
                    continue
                if parody_title is None:
                    words = text.split()
                    if (
                        ALL_CAPS_RE.match(text)
                        and len(words) <= 8
                        and text.upper() != entry["anchor"].upper()
                        and not text.startswith("HTTP")
                    ):
                        parody_title = text
                        continue
                lyrics_lines.append(text)

            notes = []
            lyrics = "\n".join(lyrics_lines).strip()
            if FILL_BLANK_RE.search(lyrics):
                notes.append("letra com lacunas (________)")
            if UNKNOWN_RE.search(entry["anchor"]) or "????" in lyrics:
                notes.append("nome/original com ??? (a confirmar)")
            if any("procura lá no youtube" in ln.lower() for ln in lyrics_lines):
                notes.append("sem link: 'procura lá no youtube'")

            entry.update(
                {
                    "parodyTitle": parody_title or entry["anchor"],
                    "authors": author,
                    "links": links,
                    "lyrics": lyrics,
                    "needsReview": True,
                    "reviewNotes": notes,
                }
            )

    result = {
        "source": Path(docx_path).name,
        "generatedBy": "scripts/import-docx/parse_catalogo.py",
        "sections": [
            {
                "name": s["name"],
                "status": classify_section(s["name"]),
                "entries": [
                    {k: v for k, v in e.items() if k not in ("start",)}
                    for e in s["entries"]
                    if "parodyTitle" in e
                ],
            }
            for s in sections
        ],
    }

    out = Path(out_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    total = sum(len(s["entries"]) for s in result["sections"])
    print(f"OK: {total} fichas em {len(result['sections'])} seções → {out}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(1)
    main(sys.argv[1], sys.argv[2])
