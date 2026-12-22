# Ki-Karro-Okê — acervo e catálogo público

Acervo permanente e site do **Ki-Karro-Okê**, o karaokê de paródias da
[Ameciclo](https://ameciclo.org). Quem canta os carros espanta!

- **Acervo:** fichas (`parodies/<slug>/metadata.json`) + arquivos autorizados, versionados neste repositório.
- **Site:** app [TanStack Start](https://tanstack.com/start) em `site/` — navegação, busca (inclusive por trechos de letra), vídeos de karaokê via YouTube e downloads autorizados.
- **Catálogo agregado:** `catalog.json` (raiz) e `site/src/data/catalog.json`, gerados pelo script de build e validados no CI.

Veja o [PRD](docs/PRD.md) e o [checklist](docs/checklist.md) para o desenho completo.

## Estrutura

```
parodies/<slug>/metadata.json   fichas (fonte da verdade)
catalog.schema.json             contrato do catálogo
catalog.json                    agregado gerado (não edite à mão)
scripts/build-catalog.mjs       agrega fichas → catalog.json + site/src/data/catalog.json
scripts/import-docx/            conversão do catálogo histórico (DOCX 2019) para revisão
import/catalogo-2019.json       intermediário da importação (revisão humana obrigatória)
site/                           app TanStack Start
docs/                           PRD e checklist
```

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
`allowDownload: true`. Arquivos restritos ficam fora do catálogo público.

## Importação do catálogo histórico

```bash
# 1. DOCX → JSON intermediário (para revisão; não cria fichas)
python3 scripts/import-docx/parse_catalogo.py \
  "Catálogo - 2019. 08.12 - Ki Karro-o-kê_ - O Karaokê de paródias da Ameciclo.docx" \
  import/catalogo-2019.json

# 2. Seed de fichas reais (exemplos revisados)
python3 scripts/import-docx/make_seed.py import/catalogo-2019.json

# 3. Regenerar o catálogo
node scripts/build-catalog.mjs
```

## Site

```bash
cd site
pnpm install
pnpm dev          # http://localhost:3000
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm deploy       # Cloudflare (wrangler) — requer credenciais
```

Rotas: `/` (catálogo + busca), `/p/<slug>` (ficha), `/contribua`, `/sobre`.

## Contribuição de paródias

Sem cadastro: use a página **Contribua** do site (WhatsApp, Telegram ou
e-mail da Ameciclo). A curadoria cadastra as contribuições aqui.

## Aviso de direitos

As paródias são criações coletivas inspiradas em músicas de terceiros. Este
repositório público contém apenas mídias autorizadas para uso público. Se
você detém direitos sobre algum conteúdo e deseja sua remoção, fale com a
Ameciclo.
