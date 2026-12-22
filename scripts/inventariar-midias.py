#!/usr/bin/env python3
"""Gera o inventário local das mídias baixadas da playlist do YouTube.

Lê os arquivos de `midias/youtube/<videoId>/` (cópia local de segurança,
ignorada pelo git) e cruza cada vídeo com as fichas de `catalog.json`.
O resultado é `docs/inventario-midias.json` (versionado, sem binários).

O mapa abaixo foi conferido manualmente na curadoria de 2026-12-21:
- vídeos com o mesmo título de uma ficha entram como `catalogSlug`;
- vídeos sem ficha correspondente no catálogo histórico ficavam como órfãos
  (`catalogSlug: null`); os 3 órfãos de 2023 ganharam ficha a partir dos assets
  recebidos em 2026-12-21 (Pedalar, Caí na Vala e Dopamina);
- fichas da mesma música original (`relatedCatalogSlugs`) e gravações
  repetidas no canal (`otherVideoIdsForSameSlug`) são derivadas do catálogo.

Uso:
    python3 scripts/inventariar-midias.py \
        --midias midias/youtube \
        --catalog catalog.json \
        --out docs/inventario-midias.json
"""

import argparse
import hashlib
import json
import unicodedata
from pathlib import Path

PLAYLIST_URL = "https://www.youtube.com/playlist?list=PLZs0o6dYBhuHc6qNo3iy9jn99_T8ek43Y"

# videoId → (slug da ficha ou None, observação de curadoria)
MAPA = {
    "jR61WE_KhZc": ("anna-julia", "Título do vídeo: Sai da Rua (Anna Julia)."),
    "rlUoh6XhBhs": ("pelando-com-prazer", "Título do vídeo: Pedalando por Prazer (Me Usa)."),
    "fEEsgsqiBkw": ("moda-so-de-burgues", ""),
    "IBghOnVjmL8": ("pedalar", "Ficha nova criada a partir dos assets recebidos (2026-12-21); título do vídeo: Pedalar (Estrelar)."),
    "WkHihyCJ0bE": ("freia-que-eu-pedalo", ""),
    "zzwLE3X16Ew": ("nao-leve-a-mal", ""),
    "JXyA_FRLAKY": ("brincadeira-de-crianca", "Título do vídeo: A Cidade pra Criança."),
    "uk8omOWnXBo": ("seta", "Título do vídeo: Seta (Filha)."),
    "HQEV9Q2aHWk": ("i-want-it-that-way", "Título do vídeo: Meu IPVA (I want it that way)."),
    "8j0KYcPE6Ns": ("informal", "Título do vídeo: Informal (Manguetown)."),
    "nM2d5q9Mmh0": ("vital-e-sua-bici", ""),
    "MF41m08QtIE": ("cai-na-vala", "Ficha nova criada a partir dos assets recebidos (2026-12-21)."),
    "1MjqV1jRWnM": ("pelas-ruas-que-andei", "Vídeo ligado à ficha sincronizada."),
    "h2zH6bFXnjk": ("sao-joao-do-cicloacao", ""),
    "-J0NaH5A3uQ": ("meu-casamento", "Título do vídeo: Tô Bem Atrasado (Meu Casamento)."),
    "gh3YdvFMduk": ("menina-amanha-de-manha", ""),
    "Kspib1TmT1w": ("dopamina", "Ficha nova criada a partir dos assets recebidos (2026-12-21)."),
    "C7o8VtvTXUo": ("eu-me-apaixonei-pela-pessoa-errada", ""),
    "8HklO3rY1tQ": ("como-a-culpa-e-minha", ""),
    "n5g9K-2HavI": ("what-s-up", ""),
    "71FjF6bU1Ds": ("eu-so-quero-andar-de-bike-em-paz", "Título do vídeo: Use Your Love."),
    "gUDuwp3G0dU": ("motorista-piada-olha-o-busao", ""),
    "wjupXKoAGrI": ("na-grama", "Título do vídeo: Telegrama Na grama."),
    "l-d57uViXBI": ("me-move", "Título do vídeo: Só Love Me Move."),
    "fCrVvIr9IvU": ("raposa-e-as-uvas", ""),
    "QUyCqmjapLw": ("quatro-carrocratas", "Título do vídeo: Quatro Estações Carrocrata e tudo igual."),
    "OzxICSrAJeE": ("quando-voce-passa-bibi-bibi", ""),
    "zGOjAiLX9Fs": ("a-rua-e-reta", "Título do vídeo: Pra tirar coco A rua é reta."),
    "QTWjvQG5jsw": ("olha-o-que-o-alcool-faz", "Título do vídeo: Olha O Que O Amor Me Faz."),
    "lQLBfZiQ2jA": ("o-canto-dessa-cidade", ""),
    "8qLE5HqxPN4": ("o-bom", ""),
    "I8Zp_fKsy9c": ("no-caminho-do-bem", ""),
    "1lzx7OXg3do": ("nao-to-atropelando-ninguem", ""),
    "lbbc-XDA61E": ("pelando-com-prazer", "Título do vídeo: Me Usa Pedalando por prazer."),
    "g_f-Zwwe8yg": ("meu-erro", ""),
    "fiehaKLR1s4": ("i-saw-you-saying", ""),
    "VASMT2_0S3U": ("e-me-de-motivos", "Título do vídeo: Me Dê Motivos Quebrei um vidro."),
    "-bK61CsK-T4": ("hino-do-ceroulas", ""),
    "KPfi-b8WVWc": ("garota-de-ipanema", ""),
    "utZDsyVZWSM": ("festa-do-interior", ""),
    "XJhOc2FRnN8": ("evidencias", ""),
    "-q9G9cce30I": ("como-a-culpa-e-minha", ""),
    "I_BRhJ-tO9o": ("cheia-de-manias", "Título do vídeo: Cheia de Manias Cheia de Buzina."),
    "qhHZwryU6l8": ("apesar-de-voce-lado-a", "Vídeo ligado ao lado A (sincronizado)."),
    "tVCOZs4Tit0": ("eu-me-apaixonei-pela-pessoa-errada", ""),
    "7xKS8KL00JE": ("estrada-de-santos", ""),
    "pPmE5BTcFXw": ("essa-tal-liberdade", ""),
    "fDTF1F0Vvts": ("danca-da-manivela", ""),
    "o0MVQEoFUrw": ("magrela", "Vídeo ligado à ficha principal de Aquarela/Magrela."),
    "J7xtpM4AGvY": ("bike-ou-magrela", "Título do vídeo: Baile de Favela."),
    "cUGegaMKiBI": (
        "bom-senso",
        "Vídeo ligado à ficha não sincronizada (DJ Mendigão); há outra ficha de Bom Senso.",
    ),
    "tVTxb_3_lPg": (
        "escravos-de-jo-versao-b",
        "Ambiguidade resolvida pela letra em Markdown do acervo: 'Noiados de pó' (André Valença) é a versão B de Escravos de Jó.",
    ),
    "dYFVnu5RXJY": ("is-this-love", ""),
    "erIdoRS1vJo": ("tremendo-vacilao", ""),
    "nP2v8WP-glw": ("minha-bicicleta-pesa-uma-tonelada", ""),
    "DwB8yoFGIlE": ("lua-de-cristal", ""),
    "jsiaiEI6Z78": ("cromado-bombril", "Título do vídeo: Lourinha Bombril."),
    "j-DBack3RII": ("ana-maria", ""),
    "zGfG5mYdr0g": ("a-ciclofaixa", "Título do vídeo: A Barata."),
}


def norm(text: str) -> str:
    decomposed = unicodedata.normalize("NFD", text)
    return "".join(
        ch for ch in decomposed if unicodedata.category(ch) != "Mn"
    ).lower().strip()


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--midias", type=Path, default=Path("midias/youtube"))
    parser.add_argument("--catalog", type=Path, default=Path("catalog.json"))
    parser.add_argument("--out", type=Path, default=Path("docs/inventario-midias.json"))
    args = parser.parse_args()

    catalog = json.loads(args.catalog.read_text())["entries"]
    by_slug = {entry["slug"]: entry for entry in catalog}
    by_original: dict[str, list[str]] = {}
    for entry in catalog:
        by_original.setdefault(norm(entry["originalTitle"]), []).append(entry["slug"])

    # Vídeos que apontam para a mesma ficha (gravações repetidas no canal).
    videos_by_slug: dict[str, list[str]] = {}
    for video_id, (slug, _) in MAPA.items():
        if slug:
            videos_by_slug.setdefault(slug, []).append(video_id)

    videos = []
    missing = []
    for video_id, (slug, note) in MAPA.items():
        video_dir = args.midias / video_id
        info_path = video_dir / f"{video_id}.info.json"
        video_path = video_dir / f"{video_id}.mp4"
        thumb_path = video_dir / f"{video_id}.jpg"

        if not video_path.is_file():
            missing.append(video_id)
            continue

        info = json.loads(info_path.read_text()) if info_path.is_file() else {}
        entry = by_slug.get(slug) if slug else None
        if slug and entry is None:
            raise SystemExit(f"slug {slug!r} não existe no catálogo (vídeo {video_id})")

        related_slugs = []
        if entry:
            related_slugs = [
                s
                for s in by_original.get(norm(entry["originalTitle"]), [])
                if s != slug
            ]
        other_videos = [
            vid for vid in videos_by_slug.get(slug or "", []) if vid != video_id
        ]

        videos.append(
            {
                "videoId": video_id,
                "title": info.get("title"),
                "durationSeconds": info.get("duration"),
                "uploadDate": info.get("upload_date"),
                "url": info.get("webpage_url")
                or f"https://www.youtube.com/watch?v={video_id}",
                "catalogSlug": slug,
                "catalogTitle": entry["title"] if entry else None,
                "relatedCatalogSlugs": related_slugs,
                "otherVideoIdsForSameSlug": other_videos,
                "curationNote": note,
                "localPath": video_path.as_posix(),
                "sizeBytes": video_path.stat().st_size,
                "sha256": sha256_file(video_path),
                "width": info.get("width"),
                "height": info.get("height"),
                "fps": info.get("fps"),
                "thumbnailPath": thumb_path.as_posix()
                if thumb_path.is_file()
                else None,
                "infoPath": info_path.as_posix() if info_path.is_file() else None,
            }
        )

    matched = [v for v in videos if v["catalogSlug"]]
    orphans = [v for v in videos if not v["catalogSlug"]]
    matched_slugs = sorted({v["catalogSlug"] for v in matched})
    videos_without_catalog = [e["slug"] for e in catalog if e["slug"] not in matched_slugs]

    inventory = {
        "source": {
            "playlistUrl": PLAYLIST_URL,
            "channel": "Ameciclo",
            "catalogEntries": len(catalog),
            "generatedBy": "scripts/inventariar-midias.py",
            "generatedAt": "2026-12-21",
        },
        "summary": {
            "playlistVideosInMap": len(MAPA),
            "downloadedVideos": len(videos),
            "missingDownloads": missing,
            "matchedVideos": len(matched),
            "orphanVideos": len(orphans),
            "matchedCatalogEntries": len(matched_slugs),
            "catalogEntriesWithoutPlaylistVideo": len(videos_without_catalog),
            "totalBytes": sum(v["sizeBytes"] for v in videos),
        },
        "videos": videos,
        "orphanVideoIds": [v["videoId"] for v in orphans],
        "catalogEntriesWithoutPlaylistVideo": videos_without_catalog,
        "missingVideoIds": missing,
    }

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(inventory, ensure_ascii=False, indent=2) + "\n")
    total_gb = inventory["summary"]["totalBytes"] / (1024**3)
    print(
        f"OK: {len(videos)}/{len(MAPA)} vídeos baixados "
        f"({total_gb:.2f} GiB); {len(matched)} ligados a {len(matched_slugs)} fichas; "
        f"{len(orphans)} órfãos; {len(missing)} faltando → {args.out}"
    )


if __name__ == "__main__":
    main()
