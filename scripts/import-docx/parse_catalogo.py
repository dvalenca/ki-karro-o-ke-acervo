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
ALL_CAPS_RE = re.compile(r"^[A-ZÀ-Ü0-9 .,'’!?/&()—-]*$")
PAREN_LINE_RE = re.compile(r"^\((.+)\)$")
TITLE_LIKE_RE = re.compile(
    r"\b(?:que|eu|voce|você|pra|para|com|sem|meu|minha|seu|sua)\b",
    re.IGNORECASE,
)
DOCX_TAIL_RE = re.compile(r"^Manual de colocação de adição de paródias", re.IGNORECASE)
FOOTER_LINE_RE = re.compile(
    r"^(?:mais sucessos em:?|ki-karro-o-ke\.ameciclo\.org|www\.ameciclo\.org)\s*$",
    re.IGNORECASE,
)
LABEL_HINT_RE = re.compile(r"karaoke|instrumental|playback", re.IGNORECASE)
SECTION_RE = re.compile(r"^MÚSICAS")
FILL_BLANK_RE = re.compile(r"_{3,}")
UNKNOWN_RE = re.compile(r"\?{2,}")


def clean_heading(text: str) -> str:
    return text.strip()


def looks_like_author(content: str) -> bool:
    """Heurística para distinguir autoria de vozes de apoio/indicações.

    Autoria no DOCX aparece como nomes próprios (palavras capitalizadas, com
    partículas como "e", "da", "de", "do"); já "(E eu também)", "(2x)" ou
    "(carrocrata)" não parecem nomes.
    """
    words = [w for w in re.split(r"[\s,]+", content.strip()) if w]
    if not words:
        return False
    particles = {"e", "da", "de", "do", "das", "dos", "d'", "d’", "&"}
    has_capitalized = False
    for word in words:
        if word.lower() in particles:
            continue
        if not word[:1].isupper():
            return False
        has_capitalized = True
    return has_capitalized


def parse_author(text: str):
    """Autoria pode vir em linha própria "(...)" (nunca no meio da letra).

    Linhas entre parênteses no meio da letra costumam ser vozes de apoio,
    indicações ou comentários (ex.: "(carrocrata)", "(2x)"). Só tratamos como
    autoria quando aparecem no preâmbulo da ficha, antes da primeira linha da
    letra. Retorna (resto_sem_autor, autor).
    """
    line = PAREN_LINE_RE.match(text.strip())
    if line:
        return "", line.group(1).strip()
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

    # Monta a lista linear de âncoras (com limites de bloco).
    # O bloco de uma ficha termina no próximo título (de ficha OU de seção),
    # para que o título da seção seguinte não seja absorvido pela última ficha.
    all_heading_starts = sorted(i for i, _ in headings)
    anchors = [(e["anchor"], e["start"]) for s in sections for e in s["entries"]]
    bounds = {}
    for _, start in anchors:
        next_headings = [h for h in all_heading_starts if h > start]
        bounds[start] = next_headings[0] if next_headings else len(paragraphs)

    for section in sections:
        for entry in section["entries"]:
            start = entry["start"] + 1
            end = bounds[entry["start"]]
            block = [t for t in paragraphs[start:end] if t.strip()]
            # O DOCX termina com um manual de edição depois da última ficha;
            # não faz parte da letra.
            # Rodapé institucional inserido entre páginas/seções do DOCX
            # (ex.: "Mais sucessos em:" + "ki-karro-o-ke.ameciclo.org") não
            # faz parte da letra.
            for idx, text in enumerate(block):
                if DOCX_TAIL_RE.match(text.strip()):
                    block = block[:idx]
                    break
            for idx, text in enumerate(block):
                if FOOTER_LINE_RE.match(text.replace("\u00a0", " ").strip()):
                    block = block[:idx]
                    break
            if not block:
                continue

            links, rest = split_links(block)
            # Um mesmo parágrafo do DOCX pode conter título, autoria e letra
            # separados por quebras de linha suaves (<w:br/>).
            lines = [
                part
                for raw in rest
                for part in raw.replace("\u00a0", " ").split("\n")
            ]

            # Ocorrências repetidas de uma linha entre parênteses são vozes de
            # apoio/indicações da letra (ex.: "(carrocrata)"), não autoria.
            paren_counts = {}
            for text in lines:
                m = PAREN_LINE_RE.match(text.strip())
                if m:
                    key = re.sub(r"\s+", " ", m.group(1).strip().lower())
                    paren_counts[key] = paren_counts.get(key, 0) + 1

            author = None
            parody_title = None
            lyrics_lines = []
            extra_notes = []
            in_metadata = True
            for idx, raw_text in enumerate(lines):
                text = raw_text.strip()
                if not text:
                    if not in_metadata:
                        lyrics_lines.append("")
                    continue

                if in_metadata and text.lower().startswith("(sem versão"):
                    extra_notes.append("sem versão karaokê (nota do catálogo)")
                    continue

                if in_metadata:
                    m = PAREN_LINE_RE.match(text)
                    if m:
                        content = m.group(1).strip()
                        key = re.sub(r"\s+", " ", content.lower())
                        repeated = paren_counts.get(key, 0) > 1
                        if repeated:
                            in_metadata = False
                            lyrics_lines.append(text)
                            continue
                        if (
                            parody_title is None
                            and TITLE_LIKE_RE.search(content)
                        ):
                            # Título alternativo colocado entre parênteses
                            # (ex.: "(Freia que eu Pedalo)").
                            parody_title = content
                            continue
                        if author is None and looks_like_author(content):
                            author = content
                            continue
                        in_metadata = False
                        lyrics_lines.append(text)
                        continue

                    stripped = raw_text.strip()
                    words = stripped.split()
                    has_alnum = any(ch.isalnum() for ch in stripped)
                    if (
                        parody_title is None
                        and has_alnum
                        and ALL_CAPS_RE.match(stripped)
                        and len(words) <= 8
                        and not stripped.startswith("HTTP")
                    ):
                        # Título da paródia em caixa alta. Pode ser igual ao
                        # título original (ex.: "TREMENDO VACILÃO"): nesse caso
                        # também consumimos a linha para não duplicá-la na letra.
                        parody_title = stripped
                        continue

                    # Título alternativo em caixa mista seguido de autoria entre
                    # parênteses (ex.: "Rasga a tanga" / "(Daniel Valença)").
                    if parody_title is None and len(words) <= 10 and len(stripped) <= 70:
                        next_text = next(
                            (l.strip() for l in lines[idx + 1 :] if l.strip()), ""
                        )
                        next_paren = PAREN_LINE_RE.match(next_text)
                        if next_paren:
                            content = next_paren.group(1).strip()
                            key = re.sub(r"\s+", " ", content.lower())
                            if (
                                paren_counts.get(key, 0) == 1
                                and looks_like_author(content)
                            ):
                                parody_title = stripped
                                continue

                    # Primeira linha que não é metadado: começa a letra.
                    in_metadata = False

                lyrics_lines.append(raw_text.strip())

            notes = []
            notes.extend(extra_notes)
            lyrics = re.sub(r"\n{3,}", "\n\n", "\n".join(lyrics_lines)).strip()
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
