# Ki-Karro-Okê — acervo e catálogo público

Acervo permanente e site do **Ki-Karro-Okê**, o karaokê de paródias da
[Ameciclo](https://ameciclo.org). Quem canta os carros espanta!

- **Acervo:** fichas (`parodies/<slug>/metadata.json`) + arquivos autorizados (`parodies/<slug>/assets/`), versionados neste repositório.
- **Site:** app [TanStack Start](https://tanstack.com/start) em `site/` — navegação, busca (inclusive por trechos de letra), vídeos e gravações das paródias, links da música de referência, capas, letras sincronizadas e projetos do Kary.
- **Catálogo agregado:** `catalog.json` (raiz) e `site/src/data/catalog.json`, gerados pelo script de build e validados no CI.
- **Editor:** [Kary Karaokê](https://github.com/Ameciclo/kary-ki-karro-o-ke) (fork do Kary), que importa o `catalog.json`/arquivos do acervo para editar letras sincronizadas.

Veja o [PRD](docs/PRD.md) e o [checklist](docs/checklist.md) para o desenho completo.

## Estrutura

```
parodies/<slug>/metadata.json   fichas (fonte da verdade)
parodies/<slug>/assets/         mídias do acervo (capas WebP, LRC, projeto .kary, gravações)
catalog.schema.json             contrato do catálogo
catalog.json                    agregado gerado (não edite à mão)
scripts/build-catalog.mjs       agrega fichas → catalog.json + site/src/data/catalog.json
scripts/importar-assets.py      categoriza os assets recebidos e gera docs/inventario-assets.json
scripts/import-docx/            conversão do catálogo histórico (DOCX 2019), mantida como referência
scripts/inventariar-midias.py   cruza playlist baixada × fichas → docs/inventario-midias.json
import/links-referencia.json    classificação dos links históricos (referência × karaokê da referência)
site/                           app TanStack Start
docs/                           PRD, checklist e inventários de mídias/assets
```

> O DOCX original, o intermediário `import/catalogo-2019.json`, a conversa
> inicial, as pastas brutas de assets (`ki-karro-oke-assets/` e
> `parodias-gravadas/`) e a cópia local `midias/` foram arquivados fora do
> repositório em 2026-12-21 (não versionados); as fichas e os assets finais em
> `parodies/` são a fonte da verdade.

## Como adicionar/atualizar uma paródia

1. Crie ou edite `parodies/<slug>/metadata.json` seguindo o
   [catalog.schema.json](catalog.schema.json) (o `catalogId` nunca muda; o
   `slug` é minúsculo com hífens e define a URL `/p/<slug>`).
2. Rode o gerador e confira a validação:

   ```bash
   node scripts/build-catalog.mjs
   ```

3. Confira a ficha no site (`pnpm --dir site dev`) e abra um pull request.

**Regras de publicação:** o site só exibe mídias com `rightsStatus: "cleared"`
e `allowPlayback: true`; o botão de download só aparece com
`allowDownload: true`. O gerador exporta para o catálogo público somente
assets `cleared`; arquivos pendentes/incertos/restritos ficam apenas na
ficha-fonte (`parodies/<slug>/metadata.json`).

### Tipos de mídia e links

| Tipo | O que é | Aparece no site? |
|---|---|---|
| `karaoke_video` / `sung_video` | vídeo da **própria paródia** (canal da Ameciclo) | sim, com embed `youtube-nocookie` |
| `sung_audio` | gravação cantada da **própria paródia** (ex.: acervo Solta o Frei) | sim, player e download autorizado |
| `reference_video` | link da **música de referência** (música original) | sim, como link externo |
| `reference_karaoke_video` | link do **karaokê/playback da referência** | sim, como link externo |
| `karaoke_audio` / `instrumental` / `original_audio` | áudios da referência recebidos em 2023 | somente com `rightsStatus: cleared` (hoje ficam `pending`/locais) |
| `cover` | capa da paródia (WebP otimizado) | sim, no card e na ficha |
| `timed_lyrics` | letra sincronizada (`.lrc`) | sim, download |
| `kary_project` | projeto importável no Kary (`.kary`) | sim, download |
| `other` | links históricos/indisponíveis ou busca do YouTube | apenas se `allowPlayback: true` |

Os links históricos do DOCX de 2019 foram reclassificados em
`import/links-referencia.json` (verificação via YouTube em 2026-12-21):
26 são karaokê/playback/da referência, 6 são vídeos da música original, 19
estavam indisponíveis (preservados na ficha-fonte, ocultos no site) e 1 é
uma busca do YouTube. Os 59 vídeos da playlist da Ameciclo foram integrados
às fichas como `karaoke_video` (56 fichas; 3 fichas novas criadas para os
antigos órfãos: Pedalar, Dopamina e Caí na Vala).

## Importação do catálogo histórico

A importação do DOCX de 2019 já foi concluída e o arquivo original e o JSON
intermediário foram arquivados fora do repositório (não versionados) em
2026-12-21. Os scripts em `scripts/import-docx/` permanecem para referência
caso seja necessário reprocessar o DOCX arquivado:

```bash
# 1. DOCX arquivado → JSON intermediário (para revisão; não cria fichas)
python3 scripts/import-docx/parse_catalogo.py "<caminho-do-DOCX>" /tmp/catalogo-2019.json

# 2. Gerar fichas (preserva o seed; --force reescreve as geradas)
python3 scripts/import-docx/import_all.py /tmp/catalogo-2019.json --force

# 3. Reaplicar assets/links e regenerar o catálogo
python3 scripts/importar-assets.py
node scripts/build-catalog.mjs
```

As 97 fichas do catálogo histórico ficam em `parodies/<slug>/metadata.json`,
além das 3 fichas criadas a partir dos assets recebidos em 2026-12-21
(`pedalar`, `dopamina` e `cai-na-vala`), totalizando 100 fichas. As 8 fichas
do seed (`make_seed.py`) permanecem com curadoria própria e são preservadas
pelo importador. Pendências do DOCX (lacunas, originais desconhecidos, letras
incompletas) viram itens de revisão na fila de curadoria.

Depois de reimportar fichas geradas (`import_all.py --force`), rode o
importador de assets para reaplicar links reclassificados, vídeos e mídias:

```bash
python3 scripts/importar-assets.py
node scripts/build-catalog.mjs
```

## Importação dos assets recebidos

As pastas brutas das exportações do Telegram (`ki-karro-oke-assets/` e
`parodias-gravadas/`) ficam **fora do Git** (ver `.gitignore`) e foram
arquivadas em pasta temporária local após a importação em 2026-12-21. Para
reprocessá-las, informe os caminhos com `--assets-dir` e `--recordings-dir`.
O script `scripts/importar-assets.py` categoriza e importa o conteúdo:

- **capas PNG** → `assets/cover.webp` (1280 px, públicas, `cleared`);
- **projetos `.kleproj`** → `assets/projeto.kary` (`kary_project`, convertido
  pelo Kary; requer `bun` e o repositório `kary-ki-karro-o-ke` ao lado) +
  `assets/letra.lrc` (`timed_lyrics`), públicos;
- **paródias gravadas** (MP3 e WAV do acervo "Assets Solta o Frei") →
  `assets/gravacao-cantada.mp3` (`sung_audio`, público; WAVs convertidos para
  MP3 128 kbps);
- **áudios de referência** (karaokês MP3/M4A, instrumentais e originais) →
  cópia local em `assets/` com `rightsStatus: pending`, ocultos do catálogo
  público e ignorados pelo Git até revisão de direitos;
- **letras `.md` e fotos** → mapeadas apenas em `docs/inventario-assets.json`
  para curadoria (fontes editoriais/prévias, não viram assets).

O mapa completo (arquivo × ficha × tipo × status × sha256) fica em
`docs/inventario-assets.json`.

## Site

```bash
cd site
pnpm install
pnpm dev          # http://localhost:3000 (roda build-catalog antes)
pnpm lint
pnpm typecheck
pnpm test
pnpm build        # prebuild sincroniza catálogo + cópia pública dos assets
pnpm deploy       # Cloudflare (wrangler) — requer credenciais
```

Rotas: `/` (catálogo + busca + chips de situação, temas multi-seleção e mídia — vídeo da paródia ou paródia gravada), `/p/<slug>`
(ficha com vídeo/gravação da paródia, música de referência, capa, arquivos do
acervo e versões relacionadas), `/contribua` (WhatsApp, Telegram, e-mail,
GitHub e Kary Karaokê), `/sobre` e `/sitemap.xml` (gerado dinamicamente com a
origem da requisição). Os arquivos públicos de `parodies/<slug>/assets/` são
copiados para `site/public/parodies/` pelo `build-catalog.mjs` (pasta gerada,
ignorada pelo Git).

## Cópia local das mídias (curadoria)

Os vídeos da playlist da Ameciclo baixados para segurança ficam fora do Git
(originalmente em `midias/youtube/<videoId>/`; arquivados em pasta temporária
local em 2026-12-21). O inventário versionado em `docs/inventario-midias.json`
registra o mapa playlist × fichas, órfãos, duplicatas, tamanhos e hashes:

```bash
python3 scripts/inventariar-midias.py --midias <pasta-dos-videos>
```

## Contribuição de paródias

Sem cadastro: use a página **Contribua** do site (WhatsApp, Telegram, e-mail
da Ameciclo, issues/pull requests no GitHub ou o editor Kary Karaokê). A
curadoria cadastra as contribuições aqui.

### Integração com o Kary

Os descritores do acervo seguem o que o Kary Karaokê já importa
(`importAcervoFile`): `catalog.json` ou um ZIP com `parodies/<slug>/assets/`
(`cover`, `timed_lyrics`, `kary_project`, `instrumental`, `karaoke_audio`,
`sung_audio`, `original_audio`). Projetos `.kleproj` antigos são convertidos
para `.kary` no importador; também podem ser abertos diretamente no Kary em
**Importar projeto**.

## Aviso de direitos

As paródias são criações coletivas inspiradas em músicas de terceiros. Este
repositório público contém apenas mídias autorizadas para uso público. Se
você detém direitos sobre algum conteúdo e deseja sua remoção, fale com a
Ameciclo.
