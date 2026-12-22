#!/usr/bin/env python3
"""Categoriza e importa os assets recebidos (exportação do Telegram) para o acervo.

O script é idempotente e faz, para cada ficha em `parodies/<slug>/metadata.json`:

1. reclassifica os links do catálogo histórico (DOCX 2019) segundo
   `import/links-referencia.json` — paródia × música de referência × karaokê da
   referência × links históricos indisponíveis;
2. adiciona os vídeos das paródias da playlist da Ameciclo a partir de
   `docs/inventario-midias.json` (tipo `karaoke_video`);
3. importa a pasta de assets recebida (`ki-karro-oke-assets/`):
   - capas PNG → `parodies/<slug>/assets/cover.webp` (públicas, otimizadas);
   - projetos `.kleproj` → `assets/projeto.kary` (`kary_project`, importável no
     Kary) + `assets/letra.lrc` (`timed_lyrics`), públicos;
   - áudios de referência (MP3/M4A) → cópia local em `parodies/<slug>/assets/`,
     registrados como `rightsStatus: pending` (ocultos do catálogo público e
     ignorados pelo Git até revisão de direitos);
   - letras `.md` e fotos são mapeadas apenas no inventário de curadoria;
4. cria as 3 fichas que existiam na playlist/asset e faltavam no catálogo de
   2019 (Pedalar/Estrelar, Dopamina/Eu Amo Você e Caí na Vala/Dormi na Praça);
5. gera `docs/inventario-assets.json` com o mapa completo dos arquivos.

Uso:
    python3 scripts/importar-assets.py
    python3 scripts/importar-assets.py --assets-dir /caminho/ki-karro-oke-assets
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import struct
import subprocess
import tempfile
import unicodedata
import zipfile
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PARODIES_DIR = ROOT / "parodies"
LINKS_MAP_PATH = ROOT / "import" / "links-referencia.json"
INVENTORY_MIDIAS_PATH = ROOT / "docs" / "inventario-midias.json"
INVENTORY_ASSETS_PATH = ROOT / "docs" / "inventario-assets.json"
DEFAULT_ASSETS_DIR = ROOT / "ki-karro-oke-assets"
DEFAULT_RECORDINGS_DIR = ROOT / "parodias-gravadas"
DEFAULT_KARY_CONVERTER = ROOT.parent / "kary-ki-karro-o-ke" / "scripts" / "convert-kleproj.ts"

ASSET_PRIORITY = {
    "karaoke_video": 0,
    "sung_video": 0,
    "sung_audio": 1,
    "cover": 2,
    "timed_lyrics": 3,
    "kary_project": 4,
    "karaoke_audio": 5,
    "instrumental": 6,
    "original_audio": 7,
    "reference_video": 8,
    "reference_karaoke_video": 9,
    "other": 10,
}

MANAGED_ASSET_PATH_PREFIXES = (
    "assets/cover.webp",
    "assets/letra.lrc",
    "assets/projeto.kary",
    "assets/karaoke-referencia",
    "assets/instrumental-referencia",
    "assets/musica-referencia",
    "assets/gravacao-parodia",
    "assets/gravacao-cantada",
)

# ---------------------------------------------------------------------------
# Mapa dos assets recebidos (arquivo original → fichas)
# ---------------------------------------------------------------------------

# Capas: as duas duplicatas idênticas foram deduplicadas por sha256.
COVERS = {
    "A Barata - A Ciclofaixa.png": ["a-ciclofaixa"],
    "Agalopado - Atropelado.png": ["atropelado"],
    "À Palo Seco - Moda só de Burguês.png": ["moda-so-de-burgues"],
    "Apesar de você - Um pedal e você.png": ["apesar-de-voce-lado-a"],
    "Até o fim - Caí do Selim.png": ["ate-o-fim"],
    "Bella Ciao - Não leve a mal.png": ["nao-leve-a-mal"],
    "Brincadeira de Criança - A Cidade pra Criança.png": ["brincadeira-de-crianca"],
    "Caravana - Savana.png": ["caravana"],
    "Estrelar - Pedalar.png": ["pedalar"],
    "Eu amo você - Dopamina.png": ["dopamina"],
    "Feira de Mangaio - Freia que eu pedalo.png": ["freia-que-eu-pedalo"],
    "Filha - Seta.png": ["seta"],
    "Hino do Ceroulas - Eu vou esse ano de bike.png": ["hino-do-ceroulas"],
    "I saw you saying - # Eu não te vi.png": ["i-saw-you-saying"],
    "I want it that way - Meu IPVA.png": ["i-want-it-that-way"],
    "Is this love - Meu guia.png": ["is-this-love"],
    "Manguetown - Informal.png": ["informal"],
    "Me usa - Pedalando com prazer.png": ["pelando-com-prazer"],
    "Meu casamento - Tô atrasado.png": ["meu-casamento"],
    "Na Grama - Telegrama - Kikarrookê.png": ["na-grama"],
    "Pelas ruas que andei - Procurei, procurei, procurei.png": ["pelas-ruas-que-andei"],
    "Raposa e as Uvas - Folga em Todas as Juntas.png": ["raposa-e-as-uvas"],
    "São João na Roça - São João do Cicloação.png": ["sao-joao-do-cicloacao"],
    "Vital e sua moto - Vital e sua bici.png": ["vital-e-sua-bici"],
}

COVER_DUPLICATES = {
    "Folga em todas as juntas.png": "Raposa e as Uvas - Folga em Todas as Juntas.png",
    "Pedalar - Estrelar - Kikarrookê.png": "Estrelar - Pedalar.png",
}

# Karaokês da música de referência em MP3 (50 arquivos; 1 duplicata exata).
# Valor: lista de slugs que recebem o áudio (a mesma referência pode servir a
# mais de uma versão da paródia) e, opcionalmente, o tipo do asset.
MP3 = {
    "A Barata (Karaokê).mp3": ["a-ciclofaixa"],
    "Ana Maria (Karaokê).mp3": ["ana-maria"],
    "Apesar de Você (Karaokê).mp3": ["apesar-de-voce-lado-a", "apesar-de-voce-lado-b"],
    "Apesar de você  (Karaokê).mp3": ["apesar-de-voce-lado-a", "apesar-de-voce-lado-b"],
    "À Palo Seco (Karaokê).mp3": ["moda-so-de-burgues"],
    "Aquarela (Karaokê).mp3": ["magrela", "magrela-versao-2"],
    "As Quatro Estações (Karaokê).mp3": ["quatro-carrocratas"],
    "Baile de Favela (Karaokê).mp3": ["bike-ou-magrela"],
    "Bom Senso (Karaokê).mp3": ["bom-senso", "bom-senso-2"],
    "Cheia de Manias (Karaokê).mp3": ["cheia-de-manias"],
    "Como a Culpa é Minha (Karaokê).mp3": ["como-a-culpa-e-minha"],
    "Como A Culpa É Minha (Karaokê).mp3": ["como-a-culpa-e-minha"],
    "Dança da Manivela (Karaokê).mp3": ["danca-da-manivela"],
    "Escravos de Jó (Karaokê).mp3": ["escravos-da-carrocracia", "escravos-de-jo-versao-b"],
    "Essa tal liberdade (Karaokê).mp3": ["essa-tal-liberdade"],
    "Estrada de Santos (Karaokê).mp3": ["estrada-de-santos"],
    "Estrelar (Karaokê).mp3": ["pedalar"],
    "Eu Me Apaixonei Pela Pessoa Errada (Karaokê).mp3": ["eu-me-apaixonei-pela-pessoa-errada"],
    "Evidências (Karaokê).mp3": ["evidencias"],
    "Festa do Interior (Karaokê).mp3": ["festa-do-interior"],
    "Garota de Ipanema (Karaokê).mp3": ["garota-de-ipanema"],
    "Hino do Ceroulas (Karaokê).mp3": ["hino-do-ceroulas"],
    "I Saw You Saying (Karaokê).mp3": ["i-saw-you-saying"],
    "Is This Love (Karaokê).mp3": ["is-this-love"],
    "Lourinha Bombril (Karaokê).mp3": ["cromado-bombril"],
    "Lua de Cristal (Karaokê).mp3": ["lua-de-cristal"],
    "Me Dê Motivos (Karaokê).mp3": ["e-me-de-motivos"],
    "Me Usa (Karaokê).mp3": ["pelando-com-prazer"],
    "Me Usa Pedalando (Karaokê).mp3": ["pelando-com-prazer"],
    "Me apaixonei pela pessoa errada (Karaokê).mp3": ["eu-me-apaixonei-pela-pessoa-errada"],
    "Meu Erro (Karaokê).mp3": ["meu-erro"],
    "No Caminho do Bem (Karaokê).mp3": ["no-caminho-do-bem"],
    "Não devo nada a ninguém (Karaokê).mp3": ["nao-to-atropelando-ninguem"],
    "O Bom (Karaokê).mp3": ["o-bom"],
    "O canto dessa cidade (Karaokê).mp3": ["o-canto-dessa-cidade"],
    "Olha O Que O Amor Me Faz (Karaokê).mp3": ["olha-o-que-o-alcool-faz"],
    "Para tirar o coco (Karaokê).mp3": ["a-rua-e-reta"],
    "Pra tirar coco A rua é reta (Karaokê).mp3": ["a-rua-e-reta"],
    "Quando você passa (Turu turu) (Karaokê).mp3": ["quando-voce-passa-bibi-bibi"],
    "Quatro Estações (Karaokê).mp3": ["quatro-carrocratas"],
    "Raposa e as Uvas (Karaokê).mp3": ["raposa-e-as-uvas"],
    "Só Love (Karaokê).mp3": ["me-move"],
    "Telegrama (Karaokê).mp3": ["na-grama"],
    "Tesouro do Pirata (Karaokê).mp3": ["motorista-piada-olha-o-busao"],
    "Tremendo Vacilão (Karaokê).mp3": ["tremendo-vacilao"],
    "Use Your Love (Karaokê).mp3": ["eu-so-quero-andar-de-bike-em-paz"],
    "What's Up (Karaokê).mp3": ["what-s-up"],
    "Your Love (Karaokê).mp3": ["eu-so-quero-andar-de-bike-em-paz"],
}

MP3_DUPLICATES = {
    "Como A Culpa é Minha (Karaokê).mp3": "Como A Culpa É Minha (Karaokê).mp3",
}

# Arquivo da primeira pasta que é idêntico a uma gravação da segunda pasta
# (Assets Solta o Frei); a gravação pública entra a partir de parodias-gravadas/.
PRIMEIRA_PASTA_DUPLICADA_EM_GRAVACOES = {
    "Menina, amanha de manha - Bernardo Valença.mp3": (
        "Paródia - Menina, amanha de manha - Bernardo Valença.mp3"
    )
}

# Paródias gravadas (exportação "Assets Solta o Frei", fev/2021): arquivo → ficha.
RECORDINGS = {
    "Paródia_Apesar_de_Voce_André_Valença_e_Rafael_Cavalcanti.mp3": "apesar-de-voce-lado-a",
    "Paródia - Brincadeira de Crionça.wav": "brincadeira-de-crianca",
    "Paródia_Cromado_Bombril_Gaia_Penteado_e_André_Couto_Deco.mp3": "cromado-bombril",
    "Paródia - Estrelar - André Valença e André Couto (Deco).mp3": "pedalar",
    "Paródia - Eu amo voce (dopamina é meu combustível).wav": "dopamina",
    "Paródia_Festa_no_Interior_Bernardo_Valença_e_Rafael_Cavalcanti.mp3": "festa-do-interior",
    "Paródia - Informown - André Valença e Rafael Cavalcanti.mp3": "informal",
    "Paródia - I want it that way - Gaia e Camila.mp3": "i-want-it-that-way",
    "Paródia - Me de motivo - Marcelo Melo e Rafael Cavalcanti.mp3": "e-me-de-motivos",
    "Paródia - Me move - Gaia Penteado e Rafael Cavalcanti.mp3": "me-move",
    "Paródia - Menina, amanha de manha - Bernardo Valença.mp3": "menina-amanha-de-manha",
    "Paródia_Minha_bicicleta_pesa_uma_tonelada_Zerbinato_e_Rafael_Cavalcanti.mp3": "minha-bicicleta-pesa-uma-tonelada",
    "Paródia - Não leve a mal - GT Ciclopreto e Uana.mp3": "nao-leve-a-mal",
    "Paródia - Pelas ruas que andei, procurei ciclofaixa.wav": "pelas-ruas-que-andei",
    "Paródia - Sandy e Junior - Olha o que o alcool faz.wav": "olha-o-que-o-alcool-faz",
    "Paródia - Serrei Meu Guidom.wav": "what-s-up",
    "Paródia - Tremendo Vacilão - Gaia, Camila e Uana.mp3": "tremendo-vacilao",
}

# M4A: acompanhamentos, gravações originais e um karaokê.
M4A = {
    "Alceu_Valença_Agalopado_1977_accompaniment_A_major_83bpm_447hz.m4a": (
        ["atropelado"],
        "instrumental",
    ),
    "Backstreet_Boys_I_Want_It_That_Way_Official_HD_Video_accompaniment.m4a": (
        ["i-want-it-that-way"],
        "instrumental",
    ),
    "Bella_Ciao_Música_Original_de_la_Serie_la_Casa_de_Papel_Money_Heist.m4a": (
        ["nao-leve-a-mal"],
        "original_audio",
    ),
    "Bruno e Marrone - Dormi Na Praça (1994).m4a": (["cai-na-vala"], "original_audio"),
    "CHICO BUARQUE ATÉ O FIM-accompaniment-E major-70bpm-442hz.m4a": (
        ["ate-o-fim"],
        "instrumental",
    ),
    "Chico_Science_&_Nação_Zumbi_Manguetown_accompaniment_E_minor_133bpm.m4a": (
        ["informal"],
        "instrumental",
    ),
    "Clara_Nunes_Feira_de_Mangaio_accompaniment_B_minor_105bpm_442hz.m4a": (
        ["freia-que-eu-pedalo"],
        "instrumental",
    ),
    "Eu Amo Você-accompaniment-E major-62bpm-444hz.m4a": (
        ["dopamina"],
        "instrumental",
    ),
    "MEU CASAMENTO - KILOUCURA.m4a": (["meu-casamento"], "original_audio"),
    "Molejo_Brincadeira_de_Criança_accompaniment_E_minor_107bpm_441hz1.m4a": (
        ["brincadeira-de-crianca"],
        "instrumental",
    ),
    "Otto - Filha-accompaniment-B minor-103bpm-440hz.m4a": (
        ["seta"],
        "instrumental",
    ),
    "Pelas Ruas Que Andei.m4a": (
        ["pelas-ruas-que-andei", "pelas-ruas-que-andei-2"],
        "original_audio",
    ),
    "São João na Roça.m4a": (["sao-joao-do-cicloacao"], "original_audio"),
    "Tom_Zé_Vai_menina_amanhã_de_manhã_Go_A_Girl_Tomorrow_Morning.m4a": (
        ["menina-amanha-de-manha"],
        "original_audio",
    ),
    "Vital E Sua Moto.m4a": (["vital-e-sua-bici"], "original_audio"),
    "À PALO SECO - BELCHIOR     KARAOKÊ.m4a": (
        ["moda-so-de-burgues"],
        "karaoke_audio",
    ),
}

KLEPROJ = {
    "Alceu_Valença_Agalopado_1977_accompaniment_A_major_83bpm_447hz_.kleproj": "atropelado",
    "Backstreet_Boys_I_Want_It_That_Way_Official_HD_Video_accompaniment.kleproj": "i-want-it-that-way",
    "Bella_Ciao_Música_Original_de_la_Serie_la_Casa_de_Papel_Money_Heist.kleproj": "nao-leve-a-mal",
    "Brincadeira de Criança- Ki Karro Kê.kleproj": "brincadeira-de-crianca",
    "CHICO_BUARQUE_ATÉ_O_FIM_accompaniment_E_major_70bpm_442hz_.kleproj": "ate-o-fim",
    "Cai na Vala - Dormi Na Praça (1994)..kleproj": "cai-na-vala",
    "Eu Amo Você(dopamina) - KikarroKê.kleproj": "dopamina",
    "Informal - MAnguetown - KiKarroKê..kleproj": "informal",
    "KiKarroKê- Feira de Mangaio -KiKarroKê.kleproj": "freia-que-eu-pedalo",
    "MEU CASAMENTO - KiKarroKÊ.kleproj": "meu-casamento",
    "Menina, amanha de manha - Bernardo Valença..kleproj": "menina-amanha-de-manha",
    "Otto - Filha-accompaniment-B minor-103bpm-440hz..kleproj": "seta",
    "Pedalando com Prazer - Me Usa - Kikarrookê.kleproj": "pelando-com-prazer",
    "Pedalar - Estrelar - Kikarrookê.kleproj": "pedalar",
    "Pelas Ruas Que Andei..kleproj": "pelas-ruas-que-andei",
    "São João na Roça KiKarroKê.kleproj": "sao-joao-do-cicloacao",
    "Vital E Sua Moto..kleproj": "vital-e-sua-bici",
    "À PALO SECO - BELCHIOR     KARAOKÊ..kleproj": "moda-so-de-burgues",
}

MD = {
    "A Barata.md": "a-ciclofaixa",
    "Agalopado.md": "atropelado",
    "Ana Maria.md": "ana-maria",
    "À Palo Seco.md": "moda-so-de-burgues",
    "Apesar De Você - Lado A.md": "apesar-de-voce-lado-a",
    "Apesar De Você - Lado B.md": "apesar-de-voce-lado-b",
    "Aquarela - Lado A.md": "magrela",
    "Aquarela - Lado B.md": "magrela-versao-2",
    "Até O Fim.md": "ate-o-fim",
    "Baile De Favela.md": "bike-ou-magrela",
    "Bella Ciao (Não Leve A Mal).md": "nao-leve-a-mal",
    "Bom Senso.md": "bom-senso",
    "Brincadeira De Criança.md": "brincadeira-de-crianca",
    "Caravana.md": "caravana",
    "Cheia De Manias.md": "cheia-de-manias",
    "Cohab City.md": "mamede-cicloes",
    "Como A Culpa É Minha_.md": "como-a-culpa-e-minha",
    "Dança Da Manivela.md": "danca-da-manivela",
    "Escravos De Jó - Lado A.md": "escravos-da-carrocracia",
    "Escravos De Jó - Lado B.md": "escravos-de-jo-versao-b",
    "Essa Tal Liberdade.md": "essa-tal-liberdade",
    "Estrada De Santos.md": "estrada-de-santos",
    "Estrelar.md": "pedalar",
    "Eu amo você.md": "dopamina",
    "Evidências.md": "evidencias",
    "Feira De Mangaio.md": "freia-que-eu-pedalo",
    "Festa Do Interior.md": "festa-do-interior",
    "Filha.md": "seta",
    "Garota De Ipanema.md": "garota-de-ipanema",
    "Hino Do Ceroulas.md": "hino-do-ceroulas",
    "I Saw You Saying.md": "i-saw-you-saying",
    "I Want It That Way.md": "i-want-it-that-way",
    "Lourinha Bombril.md": "cromado-bombril",
    "Lua De Cristal.md": "lua-de-cristal",
    "Manguetown.md": "informal",
    "Me Apaixonei Pela Pessoa Errada.md": "eu-me-apaixonei-pela-pessoa-errada",
    "Me Dê Motivos.md": "e-me-de-motivos",
    "Me Usa.md": "pelando-com-prazer",
    "Menina Amanhã De Manhã.md": "menina-amanha-de-manha",
    "Meu Casamento.md": "meu-casamento",
    "Meu Erro.md": "meu-erro",
    "Meu Maracatu Pesa Uma Tonelada.md": "minha-bicicleta-pesa-uma-tonelada",
    "No Caminho Do Bem.md": "no-caminho-do-bem",
    "Não Devo Nada A Ninguém.md": "nao-to-atropelando-ninguem",
    "O Bom.md": "o-bom",
    "O Canto Dessa Cidade.md": "o-canto-dessa-cidade",
    "Olha O Que O Amor Faz.md": "olha-o-que-o-alcool-faz",
    "Para Tirar Coco.md": "a-rua-e-reta",
    "Pelas Ruas Que Andei.md": "pelas-ruas-que-andei",
    "Quando Você Passa (Turu Turu).md": "quando-voce-passa-bibi-bibi",
    "Quatro Estações.md": "quatro-carrocratas",
    "Raposa E As Uvas.md": "raposa-e-as-uvas",
    "São João Na Roça.md": "sao-joao-do-cicloacao",
    "Só Love.md": "me-move",
    "Telegrama.md": "na-grama",
    "Tesouro Do Pirata (Olha A Onda).md": "motorista-piada-olha-o-busao",
    "Tremendo Vacilão.md": "tremendo-vacilao",
    "Use Your Love.md": "eu-so-quero-andar-de-bike-em-paz",
    "Vital e Sua Moto.md": "vital-e-sua-bici",
    "What’s Up.md": "what-s-up",
}

NEW_ENTRIES = {
    "pedalar": {
        "catalogId": "pedalar",
        "title": "Pedalar",
        "slug": "pedalar",
        "originalTitle": "ESTRELAR",
        "authors": "André Valença",
        "description": "Paródia de Estrelar sobre os benefícios de pedalar no dia a dia.",
        "themes": ["motorista"],
        "lyricsStatus": "complete",
        "lyricsSource": ("md", "Estrelar.md"),
    },
    "dopamina": {
        "catalogId": "dopamina",
        "title": "Dopamina",
        "slug": "dopamina",
        "originalTitle": "EU AMO VOCÊ",
        "authors": "André Valença",
        "description": "Paródia de Eu Amo Você: a dopamina de pedalar.",
        "themes": [],
        "lyricsStatus": "complete",
        "lyricsSource": ("md", "Eu amo você.md"),
    },
    "cai-na-vala": {
        "catalogId": "cai-na-vala",
        "title": "Caí na Vala",
        "slug": "cai-na-vala",
        "originalTitle": "DORMI NA PRAÇA",
        "authors": "Gaia Lourenço",
        "description": "Paródia de Dormi na Praça: um ciclista derrubado por um carro apela ao guarda.",
        "themes": ["motorista", "cidade"],
        "lyricsStatus": "complete",
        "lyricsSource": ("kleproj", "Cai na Vala - Dormi Na Praça (1994)..kleproj"),
    },
}

# ---------------------------------------------------------------------------
# Utilidades
# ---------------------------------------------------------------------------

TIME_RE = re.compile(r"\[([^\]]*)\]")
SPECIAL_RE = re.compile(r"\{[^}]*\}")
TIME_TAG_RE = re.compile(r"^(\d+):(\d+)(?:[.:](\d+))?$")


def nfc(text: str) -> str:
    return unicodedata.normalize("NFC", text)


def slugify(text: str) -> str:
    normalized = unicodedata.normalize("NFD", text)
    ascii_text = "".join(ch for ch in normalized if unicodedata.category(ch) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", ascii_text.lower()).strip("-")


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def normalize_map(mapping: dict) -> dict:
    return {nfc(key): value for key, value in mapping.items()}


def parse_kleproj(path: Path) -> dict[int, str]:
    data = path.read_bytes()
    if len(data) < 4:
        raise ValueError(f"kleproj inválido: {path}")
    count = struct.unpack(">I", data[:4])[0]
    offset = 4
    fields: dict[int, str] = {}
    for _ in range(count):
        if offset + 8 > len(data):
            raise ValueError(f"kleproj truncado: {path}")
        key, byte_length = struct.unpack(">iI", data[offset : offset + 8])
        offset += 8
        if byte_length == 0xFFFFFFFF:
            continue
        if offset + byte_length > len(data):
            raise ValueError(f"kleproj truncado: {path}")
        fields[key] = data[offset : offset + byte_length].decode("utf-16-be")
        offset += byte_length
    if fields.get(0) != "BONIFACI":
        raise ValueError(f"kleproj sem assinatura esperada: {path}")
    return fields


def parse_time_tag(raw: str) -> float | None:
    match = TIME_TAG_RE.match(raw.strip())
    if not match:
        return None
    minutes = int(match.group(1))
    seconds = int(match.group(2))
    fraction = match.group(3) or ""
    divisor = 1 if not fraction else 10 ** len(fraction)
    return minutes * 60 + seconds + (int(fraction) / divisor if fraction else 0)


def kleproj_lrc(fields: dict[int, str]) -> str:
    raw = fields.get(8) or fields.get(3) or ""
    lines: list[str] = []
    for raw_line in raw.splitlines():
        line = SPECIAL_RE.sub("", raw_line)
        tags = list(TIME_RE.finditer(line))
        if not tags:
            continue
        text = TIME_RE.sub("", line).strip()
        if not text:
            continue
        start = parse_time_tag(tags[0].group(1))
        if start is None:
            continue
        total_centis = round(start * 100)
        minutes, centis = divmod(total_centis, 6000)
        seconds = centis / 100
        lines.append(f"[{minutes:02d}:{seconds:05.2f}]{text}")
    return "\n".join(lines) + "\n"


def kleproj_plain_lyrics(fields: dict[int, str]) -> str:
    raw = fields.get(8) or fields.get(3) or ""
    lines: list[str] = []
    for raw_line in raw.splitlines():
        cleaned = TIME_RE.sub("", SPECIAL_RE.sub("", raw_line)).strip()
        if cleaned:
            lines.append(cleaned)
        elif lines and lines[-1] != "":
            lines.append("")
    while lines and not lines[-1]:
        lines.pop()
    return "\n".join(lines)


def md_lyrics(path: Path) -> str:
    lines = path.read_text(encoding="utf-8").splitlines()
    body: list[str] = []
    started = False
    for line in lines:
        stripped = line.strip()
        if not started:
            if not stripped:
                continue
            if (
                stripped.startswith("#")
                or stripped.startswith("http")
                or stripped.lower().startswith("composição")
            ):
                continue
            started = True
        body.append(line.rstrip())
    return "\n".join(body).strip()


def write_json(path: Path, data: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def link_hard_or_copy(source: Path, target: Path) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists():
        if os.path.samefile(source, target):
            return
        target.unlink()
    try:
        os.link(source, target)
    except OSError:
        shutil.copy2(source, target)


def cover_to_webp(source: Path, target: Path) -> tuple[int, int]:
    from PIL import Image

    target.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as image:
        image.load()
        if image.mode in ("RGBA", "LA", "P"):
            image = image.convert("RGB")
        width, height = image.size
        target_width = 1280
        if width > target_width:
            target_height = round(height * target_width / width)
            image = image.resize((target_width, target_height), Image.LANCZOS)
        image.save(target, "WEBP", quality=82, method=6)
    return target_width if width > target_width else width, round(
        height * min(1, target_width / width)
    )


def convert_kary_project(
    kleproj_path: Path, target: Path, converter: Path
) -> tuple[bool, str]:
    if not converter.is_file() or shutil.which("bun") is None:
        return False, "conversor do Kary/bun não encontrado; projeto .kary não gerado"
    with tempfile.TemporaryDirectory(prefix="acervo-kleproj-") as tmp:
        tmp_dir = Path(tmp)
        input_dir = tmp_dir / "in"
        output_dir = tmp_dir / "out"
        input_dir.mkdir()
        shutil.copy2(kleproj_path, input_dir / kleproj_path.name)
        result = subprocess.run(
            ["bun", str(converter), str(input_dir), str(output_dir)],
            capture_output=True,
            text=True,
            check=False,
        )
        if result.returncode != 0:
            return False, f"falha ao converter .kleproj: {result.stderr.strip()[:200]}"
        outputs = sorted(output_dir.glob("*.kary"))
        if len(outputs) != 1:
            return False, f"conversor produziu {len(outputs)} arquivos .kary"
        target.parent.mkdir(parents=True, exist_ok=True)
        # O ZIP gerado inclui timestamp; se o project.kdl não mudou, preserva o
        # arquivo existente para o importador ser idempotente byte a byte.
        try:
            with zipfile.ZipFile(outputs[0]) as new_zip:
                new_kdl = new_zip.read("project.kdl")
            if target.is_file():
                with zipfile.ZipFile(target) as old_zip:
                    if old_zip.read("project.kdl") == new_kdl:
                        return True, ""
        except (KeyError, zipfile.BadZipFile):
            pass
        shutil.copy2(outputs[0], target)
        return True, ""


def asset_sort_key(asset: dict) -> tuple[int, str]:
    return (
        ASSET_PRIORITY.get(asset.get("type", ""), 99),
        asset.get("url") or asset.get("path") or asset.get("title") or "",
    )


# ---------------------------------------------------------------------------
# Etapas
# ---------------------------------------------------------------------------


def ensure_new_entries(assets_dir: Path) -> list[str]:
    files_dir = assets_dir / "files"
    actual = {nfc(p.name): p for p in files_dir.iterdir() if p.is_file()}
    created: list[str] = []
    for slug, spec in NEW_ENTRIES.items():
        target = PARODIES_DIR / slug / "metadata.json"
        if target.exists():
            continue
        source_kind, source_name = spec["lyricsSource"]
        source = actual[nfc(source_name)]
        if source_kind == "md":
            lyrics = md_lyrics(source)
        else:
            lyrics = kleproj_plain_lyrics(parse_kleproj(source))
        meta = {
            "catalogId": spec["catalogId"],
            "title": spec["title"],
            "slug": spec["slug"],
            "originalTitle": spec["originalTitle"],
            "authors": spec["authors"],
            "lyrics": lyrics,
            "description": spec["description"],
            "themes": spec["themes"],
            "lyricsStatus": spec["lyricsStatus"],
            "assets": [],
        }
        write_json(target, meta)
        created.append(slug)
    return created


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--assets-dir", type=Path, default=DEFAULT_ASSETS_DIR)
    parser.add_argument("--recordings-dir", type=Path, default=DEFAULT_RECORDINGS_DIR)
    parser.add_argument("--kary-converter", type=Path, default=DEFAULT_KARY_CONVERTER)
    parser.add_argument(
        "--refresh-inventory",
        action="store_true",
        help="roda build-catalog e inventariar-midias antes de importar (após criar fichas novas)",
    )
    args = parser.parse_args()

    assets_dir: Path = args.assets_dir
    files_dir = assets_dir / "files"
    if not files_dir.is_dir():
        raise SystemExit(f"Pasta de assets não encontrada: {files_dir}")

    created = ensure_new_entries(assets_dir)
    if created and not args.refresh_inventory:
        print(
            "Fichas novas criadas: "
            + ", ".join(created)
            + " — rode `node scripts/build-catalog.mjs` e "
            "`python3 scripts/inventariar-midias.py` antes de importar os vídeos "
            "(ou use --refresh-inventory)."
        )

    if args.refresh_inventory:
        subprocess.run(["node", "scripts/build-catalog.mjs"], cwd=ROOT, check=True)
        subprocess.run(["python3", "scripts/inventariar-midias.py"], cwd=ROOT, check=True)

    links_map = json.loads(LINKS_MAP_PATH.read_text(encoding="utf-8"))["links"]
    inventory_midias = json.loads(INVENTORY_MIDIAS_PATH.read_text(encoding="utf-8"))
    videos = inventory_midias.get("videos", [])
    playlist_urls = {v["url"] for v in videos}
    slugs_in_catalog = sorted(p.parent.name for p in PARODIES_DIR.glob("*/metadata.json"))

    covers = normalize_map(COVERS)
    cover_dups = normalize_map(COVER_DUPLICATES)
    mp3_map = normalize_map(MP3)
    mp3_dups = normalize_map(MP3_DUPLICATES)
    mp3_dup_recordings = normalize_map(PRIMEIRA_PASTA_DUPLICADA_EM_GRAVACOES)
    m4a_map = normalize_map(M4A)
    kleproj_map = normalize_map(KLEPROJ)
    md_map = normalize_map(MD)
    recordings_map = normalize_map(RECORDINGS)

    recordings_dir: Path = args.recordings_dir
    recordings_files_dir = recordings_dir / "files"

    # --- Conferência de cobertura dos arquivos recebidos -------------------
    actual = {nfc(p.name): p for p in files_dir.iterdir() if p.is_file()}
    expected_covers_dups = set(cover_dups) | set(cover_dups.values())
    expected_mp3_dups = set(mp3_dups) | set(mp3_dups.values())
    handled = (
        set(covers)
        | expected_covers_dups
        | set(mp3_map)
        | expected_mp3_dups
        | set(mp3_dup_recordings)
        | set(m4a_map)
        | set(kleproj_map)
        | set(md_map)
    )
    thumbs = {name for name in actual if name.endswith("_thumb.jpg")}
    unknown = sorted(set(actual) - handled - thumbs)
    if unknown:
        raise SystemExit(
            "Arquivos não mapeados na pasta de assets (adicione ao mapa):\n - "
            + "\n - ".join(unknown)
        )
    missing = sorted(handled - set(actual))
    if missing:
        raise SystemExit(
            "Arquivos mapeados mas ausentes na pasta de assets:\n - "
            + "\n - ".join(missing)
        )

    inventory_files: list[dict] = []
    category_summary: Counter[str] = Counter()
    category_bytes: Counter[str] = Counter()

    def record_file(
        source: Path,
        kind: str,
        action: str,
        mapped_slugs: list[str] | None = None,
        asset_type: str | None = None,
        rights: str | None = None,
        destinations: list[str] | None = None,
        notes: str = "",
    ) -> None:
        size = source.stat().st_size
        category_summary[kind] += 1
        category_bytes[kind] += size
        inventory_files.append(
            {
                "sourcePath": source.relative_to(ROOT).as_posix()
                if source.is_relative_to(ROOT)
                else str(source),
                "kind": kind,
                "sizeBytes": size,
                "sha256": sha256_file(source),
                "action": action,
                "mappedSlugs": mapped_slugs or [],
                "assetType": asset_type,
                "rightsStatus": rights,
                "destinations": destinations or [],
                "notes": notes,
            }
        )

    # --- Assets gerados por ficha ------------------------------------------
    generated: dict[str, list[dict]] = {slug: [] for slug in slugs_in_catalog}
    generated_paths: dict[str, set[str]] = {slug: set() for slug in slugs_in_catalog}

    def add_generated(slug: str, asset: dict) -> None:
        if slug not in generated:
            raise SystemExit(f"slug desconhecido no asset map: {slug}")
        generated[slug].append(asset)
        if "path" in asset:
            generated_paths[slug].add(asset["path"])

    def source_of(name: str) -> Path:
        return actual[nfc(name)]

    # Capas (WebP públicas)
    for file_name, slugs in sorted(covers.items()):
        source = source_of(file_name)
        destinations: list[str] = []
        width, height = 0, 0
        for slug in slugs:
            rel_path = "assets/cover.webp"
            target = PARODIES_DIR / slug / rel_path
            width, height = cover_to_webp(source, target)
            destinations.append(f"parodies/{slug}/{rel_path}")
            generated_paths[slug].add(rel_path)
            add_generated(
                slug,
                {
                    "type": "cover",
                    "provider": "github",
                    "title": "Capa da paródia",
                    "path": rel_path,
                    "allowPlayback": True,
                    "allowDownload": False,
                    "rightsStatus": "cleared",
                    "notes": "Capa recebida no acervo de assets (2023); otimizada em WebP.",
                },
            )
        record_file(
            source,
            "cover",
            "converted-webp",
            mapped_slugs=slugs,
            asset_type="cover",
            rights="cleared",
            destinations=destinations,
            notes=f"Redimensionada para {width}x{height} WebP (qualidade 82).",
        )
    for dup_name, canonical_name in sorted(cover_dups.items()):
        record_file(
            source_of(dup_name),
            "cover",
            "ignored-duplicate",
            mapped_slugs=covers.get(canonical_name, []),
            notes=f"Hash idêntico a {canonical_name}.",
        )

    # Projetos .kleproj → .kary + letra sincronizada .lrc (públicos)
    kary_failures: list[str] = []
    for file_name, slug in sorted(kleproj_map.items()):
        source = source_of(file_name)
        fields = parse_kleproj(source)
        lrc_path = "assets/letra.lrc"
        lrc_target = PARODIES_DIR / slug / lrc_path
        lrc_target.parent.mkdir(parents=True, exist_ok=True)
        lrc_target.write_text(kleproj_lrc(fields), encoding="utf-8")
        generated_paths[slug].add(lrc_path)
        add_generated(
            slug,
            {
                "type": "timed_lyrics",
                "provider": "github",
                "title": "Letra sincronizada (LRC)",
                "path": lrc_path,
                "allowPlayback": True,
                "allowDownload": True,
                "rightsStatus": "cleared",
                "notes": "Gerada a partir do projeto .kleproj recebido em 2023.",
            },
        )
        destinations = [f"parodies/{slug}/{lrc_path}"]
        kary_path = "assets/projeto.kary"
        kary_target = PARODIES_DIR / slug / kary_path
        ok, error = convert_kary_project(source, kary_target, args.kary_converter)
        if ok:
            generated_paths[slug].add(kary_path)
            add_generated(
                slug,
                {
                    "type": "kary_project",
                    "provider": "github",
                    "title": "Projeto do Kary (letra sincronizada)",
                    "path": kary_path,
                    "allowPlayback": True,
                    "allowDownload": True,
                    "rightsStatus": "cleared",
                    "notes": "Convertido do projeto .kleproj recebido em 2023; importável no Kary. O áudio de referência não está incluído.",
                },
            )
            destinations.append(f"parodies/{slug}/{kary_path}")
        else:
            kary_failures.append(f"{file_name}: {error}")
        record_file(
            source,
            "kleproj",
            "converted-kary-lrc" if ok else "converted-lrc-only",
            mapped_slugs=[slug],
            asset_type="kary_project",
            rights="cleared",
            destinations=destinations,
            notes=error if error else "Projeto convertido para .kary (Kary) e .lrc (letra sincronizada).",
        )

    # Áudios de referência (pendentes de direitos; cópia local ignorada pelo Git)
    audio_records: list[dict] = []
    for file_name, value in sorted(mp3_map.items()):
        if isinstance(value, tuple):
            slugs, asset_type = value
        else:
            slugs, asset_type = value, "karaoke_audio"
        audio_records.append(
            {
                "source": source_of(file_name),
                "slugs": slugs,
                "asset_type": asset_type,
                "ext": ".mp3",
                "title": "Karaokê da referência (áudio)",
                "note": "Karaokê da música de referência recebido em 2023 (arquivo fora do Git até revisão de direitos).",
            }
        )
    for dup_name, canonical_name in sorted(mp3_dups.items()):
        record_file(
            source_of(dup_name),
            "karaoke_audio_mp3",
            "ignored-duplicate",
            mapped_slugs=mp3_map.get(canonical_name, []),
            notes=f"Hash idêntico a {canonical_name}.",
        )
    for dup_name, recording_name in sorted(mp3_dup_recordings.items()):
        record_file(
            source_of(dup_name),
            "gravacao_cantada_mp3",
            "ignored-duplicate",
            mapped_slugs=[recordings_map.get(recording_name)] if recordings_map.get(recording_name) else [],
            notes=(
                "Hash idêntico a parodias-gravadas/files/"
                f"{recording_name}; a gravação pública entra a partir daquela pasta."
            ),
        )
    for file_name, (slugs, asset_type) in sorted(m4a_map.items()):
        if asset_type == "instrumental":
            title = "Base instrumental da referência"
            note = "Acompanhamento instrumental da referência recebido em 2023; direitos a confirmar."
        elif asset_type == "original_audio":
            title = "Música de referência (áudio original)"
            note = "Gravação original da música de referência recebida em 2023; direitos autorais a confirmar."
        else:
            title = "Karaokê da referência (áudio)"
            note = "Karaokê da música de referência recebido em 2023 (arquivo fora do Git até revisão de direitos)."
        audio_records.append(
            {
                "source": source_of(file_name),
                "slugs": slugs,
                "asset_type": asset_type,
                "ext": ".m4a",
                "title": title,
                "note": note,
            }
        )
    # Paródias gravadas (pasta "Assets Solta o Frei"): áudios públicos.
    recording_summary = {"mp3Copiados": 0, "wavConvertidos": 0, "bytesPublicados": 0}
    if recordings_files_dir.is_dir():
        rec_actual = {nfc(p.name): p for p in recordings_files_dir.iterdir() if p.is_file()}
        unknown_rec = sorted(set(rec_actual) - set(recordings_map))
        missing_rec = sorted(set(recordings_map) - set(rec_actual))
        if unknown_rec:
            raise SystemExit(
                "Gravações não mapeadas em parodias-gravadas/files/:\n - "
                + "\n - ".join(unknown_rec)
            )
        if missing_rec:
            raise SystemExit(
                "Gravações mapeadas mas ausentes em parodias-gravadas/files/:\n - "
                + "\n - ".join(missing_rec)
            )
        for file_name, slug in sorted(recordings_map.items(), key=lambda item: (item[1], item[0])):
            source = rec_actual[nfc(file_name)]
            rel_path = "assets/gravacao-cantada.mp3"
            target = PARODIES_DIR / slug / rel_path
            target.parent.mkdir(parents=True, exist_ok=True)
            if target.exists():
                target.unlink()
            if source.suffix.lower() == ".wav":
                result = subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-v",
                        "error",
                        "-i",
                        str(source),
                        "-vn",
                        "-codec:a",
                        "libmp3lame",
                        "-b:a",
                        "128k",
                        "-ar",
                        "44100",
                        str(target),
                    ],
                    capture_output=True,
                    text=True,
                    check=False,
                )
                if result.returncode != 0:
                    raise SystemExit(f"Falha ao converter {file_name}: {result.stderr.strip()}")
                action = "converted-mp3"
                recording_summary["wavConvertidos"] += 1
                notes = (
                    "Gravação recebida no acervo Assets Solta o Frei (2021); WAV original "
                    f"convertido para MP3 128 kbps. Arquivo original: {file_name}"
                )
            else:
                shutil.copy2(source, target)
                action = "copied-mp3"
                recording_summary["mp3Copiados"] += 1
                notes = (
                    "Gravação recebida no acervo Assets Solta o Frei (2021). "
                    f"Arquivo original: {file_name}"
                )
            recording_summary["bytesPublicados"] += target.stat().st_size
            generated_paths[slug].add(rel_path)
            add_generated(
                slug,
                {
                    "type": "sung_audio",
                    "provider": "github",
                    "title": "Paródia gravada (MP3)",
                    "path": rel_path,
                    "allowPlayback": True,
                    "allowDownload": True,
                    "rightsStatus": "cleared",
                    "notes": notes,
                },
            )
            record_file(
                source,
                "gravacao_cantada_wav" if source.suffix.lower() == ".wav" else "gravacao_cantada_mp3",
                action,
                mapped_slugs=[slug],
                asset_type="sung_audio",
                rights="cleared",
                destinations=[f"parodies/{slug}/{rel_path}"],
                notes=notes,
            )

    BASE_BY_TYPE = {
        "karaoke_audio": "karaoke-referencia",
        "instrumental": "instrumental-referencia",
        "original_audio": "musica-referencia",
        "sung_audio": "gravacao-parodia",
    }
    by_slug_type: dict[tuple[str, str], list[dict]] = {}
    for rec in audio_records:
        for slug in rec["slugs"]:
            by_slug_type.setdefault((slug, rec["asset_type"]), []).append(rec)
    for (slug, asset_type), recs in sorted(by_slug_type.items()):
        recs.sort(key=lambda r: r["source"].name)
        base = BASE_BY_TYPE[asset_type]
        for index, rec in enumerate(recs, start=1):
            suffix = f"-{index}" if len(recs) > 1 else ""
            rel_path = f"assets/{base}{suffix}{rec['ext']}"
            target = PARODIES_DIR / slug / rel_path
            link_hard_or_copy(rec["source"], target)
            generated_paths[slug].add(rel_path)
            add_generated(
                slug,
                {
                    "type": asset_type,
                    "provider": "github",
                    "title": rec["title"],
                    "path": rel_path,
                    "allowPlayback": False,
                    "allowDownload": False,
                    "rightsStatus": "pending",
                    "notes": rec["note"],
                },
            )
            rec.setdefault("destinations", []).append(f"parodies/{slug}/{rel_path}")
            rec.setdefault("mapped_slugs", set()).add(slug)
    for rec in audio_records:
        slugs = sorted(rec.get("mapped_slugs") or rec["slugs"])
        record_file(
            rec["source"],
            f"{rec['asset_type']}_{rec['ext'].lstrip('.')}",
            "registered-pending-audio",
            mapped_slugs=slugs,
            asset_type=rec["asset_type"],
            rights="pending",
            destinations=rec.get("destinations", []),
            notes=rec["note"],
        )

    # Letras em Markdown (fonte de curadoria; não entram como asset)
    for file_name, slug in sorted(md_map.items()):
        source = source_of(file_name)
        notes = "Letra em Markdown recebida em 2023; usada como referência editorial."
        if file_name == "I Want It That Way.md":
            notes += " O arquivo contém também a letra de IS THIS LOVE ao final."
        if slug in NEW_ENTRIES:
            notes += " Usada para criar a ficha nova."
        record_file(
            source,
            "lyrics_md",
            "mapped-lyrics-source",
            mapped_slugs=[slug],
            notes=notes,
        )
    for file_name in sorted(thumbs):
        record_file(
            source_of(file_name),
            "cover_thumbnail",
            "ignored-thumbnail",
            notes="Miniatura JPG gerada pelo Telegram; a capa PNG original foi usada.",
        )

    # Fotos da exportação (prévias/duplicatas de capas e captura do canal)
    photos_dir = assets_dir / "photos"
    if photos_dir.is_dir():
        for photo in sorted(photos_dir.iterdir()):
            if not photo.is_file():
                continue
            if photo.name.endswith("_thumb.jpg"):
                record_file(
                    photo,
                    "photo_thumbnail",
                    "ignored-thumbnail",
                    notes="Miniatura da exportação do Telegram.",
                )
            elif photo.name.startswith("photo_19@"):
                record_file(
                    photo,
                    "screenshot",
                    "ignored-screenshot",
                    notes="Captura da lista de vídeos do canal no YouTube (2023); sem uso como asset.",
                )
            else:
                record_file(
                    photo,
                    "photo_preview",
                    "ignored-cover-preview",
                    notes="Prévia JPG de capa já recebida em PNG (mesma arte); ignorada na importação.",
                )

    # --- Atualiza as fichas -------------------------------------------------
    new_assets_by_url_links = links_map
    playlist_by_slug: dict[str, list[dict]] = {}
    for video in videos:
        slug = video.get("catalogSlug")
        if not slug or slug not in generated:
            continue
        playlist_by_slug.setdefault(slug, []).append(video)

    updated = 0
    for slug in slugs_in_catalog:
        metadata_path = PARODIES_DIR / slug / "metadata.json"
        entry = json.loads(metadata_path.read_text(encoding="utf-8"))
        old_assets = entry.get("assets", [])
        kept: list[dict] = []
        reference_urls: list[str] = []
        for asset in old_assets:
            url = asset.get("url")
            rel = asset.get("path") or ""
            if url in new_assets_by_url_links:
                if url not in reference_urls:
                    reference_urls.append(url)
                continue
            if url in playlist_urls and asset.get("provider") == "youtube":
                continue
            if any(rel.startswith(prefix) for prefix in MANAGED_ASSET_PATH_PREFIXES):
                continue
            if not rel and not url:
                continue
            kept.append(asset)

        new_assets: list[dict] = []
        for video in sorted(
            playlist_by_slug.get(slug, []),
            key=lambda v: (v.get("uploadDate") or "", v.get("videoId") or ""),
        ):
            new_assets.append(
                {
                    "type": "karaoke_video",
                    "provider": "youtube",
                    "title": video.get("title") or "Vídeo da paródia (YouTube)",
                    "url": video["url"],
                    "allowPlayback": True,
                    "allowDownload": False,
                    "rightsStatus": "cleared",
                    "notes": "Vídeo do canal da Ameciclo no YouTube (playlist Ki Karro Okê).",
                }
            )
        new_assets.extend(generated.get(slug, []))

        for url in sorted(reference_urls, key=lambda u: (links_map[u].get("title", ""), u)):
            info = links_map[url]
            asset = {
                "type": info["type"],
                "provider": "youtube",
                "title": info["title"],
                "url": url,
                "allowPlayback": bool(info.get("allowPlayback", True)),
                "allowDownload": False,
                "rightsStatus": "cleared",
            }
            if info.get("notes"):
                asset["notes"] = info["notes"]
            new_assets.append(asset)

        merged = kept + new_assets
        merged.sort(key=asset_sort_key)
        entry["assets"] = merged
        write_json(metadata_path, entry)
        updated += 1

    # --- Inventário de assets ----------------------------------------------
    pdf_source = {
        "nome": "Ki-Karro-Okê Assets",
        "origem": "Exportação do Telegram (grupo criado em 27/11/2023; mensagens até 07/12/2023)",
        "pastaLocal": assets_dir.relative_to(ROOT).as_posix()
        if assets_dir.is_relative_to(ROOT)
        else str(assets_dir),
        "geradoPor": "scripts/importar-assets.py",
        "geradoEm": "2026-12-21",
    }
    recordings_source = {
        "nome": "Assets Solta o Frei",
        "origem": "Exportação do Telegram (grupo de fev/2021; novas mensagens em 24/11/2023)",
        "pastaLocal": recordings_dir.relative_to(ROOT).as_posix()
        if recordings_dir.is_relative_to(ROOT)
        else str(recordings_dir),
    }
    summary = {
        "filesAnalisados": len(inventory_files),
        "totalBytes": sum(item["sizeBytes"] for item in inventory_files),
        "porCategoria": {
            kind: {"quantidade": category_summary[kind], "bytes": category_bytes[kind]}
            for kind in sorted(category_summary)
        },
        "fichasAtualizadas": updated,
        "fichasNovas": sorted(NEW_ENTRIES),
        "capasPublicas": sum(1 for r in inventory_files if r["action"] == "converted-webp"),
        "projetosKaryPublicos": sum(
            1 for r in inventory_files if r["action"] == "converted-kary-lrc"
        ),
        "audiosPendentes": sum(
            1 for r in inventory_files if r["action"] == "registered-pending-audio"
        ),
        "gravacoesPublicas": recording_summary["mp3Copiados"]
        + recording_summary["wavConvertidos"],
        "gravacoesMp3Copiadas": recording_summary["mp3Copiados"],
        "gravacoesWavConvertidas": recording_summary["wavConvertidos"],
        "gravacoesBytesPublicados": recording_summary["bytesPublicados"],
        "linksReclassificados": len(links_map),
        "videosPlaylistIntegrados": sum(len(v) for v in playlist_by_slug.values()),
        "arquivosIgnoradosDuplicadosOuPrevia": sum(
            1
            for r in inventory_files
            if r["action"].startswith("ignored-")
        ),
        "falhasConversaoKary": kary_failures,
    }
    inventory_assets = {
        "source": pdf_source,
        "recordingsSource": recordings_source,
        "summary": summary,
        "files": inventory_files,
    }
    write_json(INVENTORY_ASSETS_PATH, inventory_assets)

    print(
        f"OK: {updated} fichas atualizadas; "
        f"{summary['capasPublicas']} capas WebP; "
        f"{summary['projetosKaryPublicos']} projetos .kary convertidos; "
        f"{summary['gravacoesPublicas']} gravações públicas "
        f"({summary['gravacoesWavConvertidas']} WAV → MP3); "
        f"{summary['audiosPendentes']} áudios de referência pendentes; "
        f"{summary['videosPlaylistIntegrados']} vídeos da playlist; "
        f"inventário → {INVENTORY_ASSETS_PATH.relative_to(ROOT)}"
    )
    if kary_failures:
        print("Avisos de conversão .kary:")
        for failure in kary_failures:
            print(" -", failure)


if __name__ == "__main__":
    main()
