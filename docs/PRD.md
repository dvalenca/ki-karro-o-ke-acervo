# PRD — Ki-Karro-Okê: catálogo público de paródias

| | |
|---|---|
| Status | Rascunho para revisão de Daniel |
| Data | 2026-12-21 |
| Etapa do plano de voo | Prepara **karaoke-02** (Criar catálogo e contribuição) |
| Repositório | `github.com/dvalenca/ki-karro-o-ke-acervo` (avaliar transferência para a org Ameciclo) |
| Acompanhamento | [checklist.md](./checklist.md) |

---

## 1. Contexto e problema

A Ameciclo produz paródias de músicas conhecidas com letras sobre o pedalar nas cidades (o "Ki-Karro-Okê"). Hoje o acervo está disperso e sem página pública consolidada:

**Fatos verificados (2026-12-21):**

- O catálogo histórico é um DOCX de 2019-08-12 com **≈96 fichas** em 4 seções: sincronizadas (38), não sincronizadas (15), duplicatas/sem versão karaokê (7) e incompletas (36). Contém **53 links do YouTube**, letras, autorias e pendências (ex.: "procura lá no youtube", original desconhecido "TACATACATACA ????", letras com lacunas).
- Em 2026-12-21 o acervo foi complementado com os assets recebidos (capas, letras em Markdown, projetos `.kleproj`, karaokês/instrumentais de referência e 17 paródias gravadas), totalizando **100 fichas**; os 19 links históricos indisponíveis foram preservados nas fichas-fonte e ocultados do site.
- O canal da Ameciclo no YouTube tem a playlist **"Ki Karro Okê - O karaokê de paródias da Ameciclo"** com **59 vídeos** (canal `UCi3D1fwF57HBu3L-1deLRVw`).
- O editor **Kary** (SvelteKit, em `~/code/kary-ki-karro-o-ke`) já está concluído e é o editor de produção — não deve ser recriado.
- O servidor local **ki-karro-oke-server** (docker, FastAPI) baixa vídeos e separa áudio (`yt-dlp`, `audio-separator`, `whisper`) — usado para produzir karaokês.
- O site institucional `ameciclo` já usa **TanStack Start** (`@tanstack/react-start ~1.168.x`), `fuse.js`, Tailwind + Radix e deploy no Cloudflare — a página deve seguir esses padrões.
- O Strapi local existe (v5.51.2), mas **não é necessário na fase 1**; fica como opção futura de gestão editorial.

**Problemas a resolver:** catálogo preso num DOCX; sem busca (inclusive por trecho de letra); sem página para ouvir/cantar/baixar; letras e vídeos desatualizados; risco de o YouTube remover conteúdo (precisa de acervo próprio).

## 2. Objetivos e não-objetivos

**Objetivo desta fase (karaoke-02):** página pública em TanStack Start para **navegar, buscar (incluindo trechos de letra), ler letras, assistir/cantar via YouTube e baixar arquivos autorizados**, com o acervo permanente versionado no GitHub.

**Não-objetivos da fase 1:**

- Painel administrativo web ou login (curadoria acontece por arquivos no repositório);
- Sistema próprio de comentários, fila de aprovação ou cadastro de colaboradores (contribuições chegam por WhatsApp/Telegram/e-mail);
- Recriar o editor Kary ou sincronização automática com ele;
- Integração com Strapi (fica opcional no futuro);
- Publicar qualquer mídia sem autorização.

## 3. Arquitetura (decisões registradas na karaoke-01)

```mermaid
flowchart LR
    DOCX[Catálogo DOCX 2019] -->|script de importação + revisão manual| GH[(GitHub · ki-karro-o-ke-acervo)]
    Kary[Editor Kary] -->|produção| GH
    GH -->|catálogo + mídias autorizadas| SITE[Site TanStack Start]
    YT[YouTube · 59 vídeos] -->|embeds| SITE
    P[Pessoas] -->|WhatsApp / Telegram / e-mail| D[Curadoria Daniel]
    D --> GH
    STRAPI[Strapi] -.->|opcional no futuro| SITE
```

Decisões já tomadas na conversa com o ChatGPT (ver `registros/karaoke-01/decisao.md`):

1. **GitHub é a fonte da verdade** do acervo (fichas + arquivos autorizados). Strapi, se vier, será vitrine editorial — não gerencia arquivos de produção.
2. **YouTube é reprodução/divulgação** dos vídeos; o site embute, não baixa do YouTube.
3. **Versões alternativas são fichas independentes** (mesmo `originalTitle`, slugs e `catalogId` próprios). Correções pequenas de uma letra ficam no histórico do git, sem nova ficha.
4. **Contribuição sem infraestrutura nova:** apenas um botão "Contribua" apontando para WhatsApp/Telegram/e-mail.
5. **Busca client-side** com normalização (acentos/caixa), incluindo letra completa e temas — catálogo pequeno dispensa motor de busca próprio.
6. **Importar o catálogo histórico sem duplicar:** o DOCX vira fichas com identificadores permanentes e situação; o Kary ganha (em outra frente) uma biblioteca de importação.
7. **Publicar somente mídia autorizada publicamente**; arquivos restritos ficam fora do catálogo público.

## 4. Público e jornadas

| Persona | Jornada principal |
|---|---|
| Cicloativista em festa/roda | Abre o catálogo no celular, escolhe uma paródia, vê a letra e canta pelo vídeo karaokê do YouTube |
| Ameciclista curioso | Navega a lista, filtra por tema (ex.: "infraestrutura"), ouve a versão cantada de rádio |
| Pessoa que lembra um trecho | Digita "vai pra ciclovia" e encontra a ficha com o trecho destacado |
| Curador (Daniel) | Atualiza/importa fichas por commit no repositório; revisa contribuições recebidas por mensagem |

## 5. Requisitos funcionais

| ID | Requisito | Prio |
|---|---|---|
| RF-01 | Listar paródias com busca e filtros (situação da letra, tema, tem/ou não vídeo) | P0 |
| RF-02 | Buscar por título, título original, artista, autoras/es, temas e **trecho da letra**, normalizando acentos/caixa, com destaque do trecho encontrado | P0 |
| RF-03 | Ficha da paródia: título, música original, autoria, temas, descrição, situação, letra completa e assets disponíveis | P0 |
| RF-04 | Reproduzir vídeos de karaokê/versão cantada via embed do YouTube (youtube-nocookie) | P0 |
| RF-05 | Reproduzir áudios autorizados (versão cantada, instrumental, karaokê) via player, a partir de arquivos do repositório | P1 |
| RF-06 | Oferecer download **somente** quando `allowDownload: true` | P0 |
| RF-07 | Exibir versões alternativas da mesma música original como fichas relacionadas (cross-link por `originalTitle`) | P1 |
| RF-08 | Página "Contribua" com links de WhatsApp, Telegram e e-mail (URLs definidas por Daniel) | P0 |
| RF-09 | Página "Sobre" explicando o projeto, os créditos e o aviso de direitos | P1 |
| RF-10 | Indicar situação da letra (`complete`, `incomplete`, `under_review`) sem bloquear a visualização | P1 |
| RF-11 | Identificar fonte histórica da ficha (documento/seção/página do DOCX) para curadoria | P2 |
| RF-12 | Adicionar ficha nova = criar `parodies/<slug>/metadata.json` + rodar o script de catálogo (fluxo documentado no README) | P1 |

## 6. Modelo de dados

Fonte de verdade: `parodies/<slug>/metadata.json` (uma ficha por paródia). O site consome `catalog.json` — agregado **gerado e validado** por script, commitado no repositório.

```ts
type LyricsStatus = "complete" | "incomplete" | "under_review";

type AssetType =
  | "karaoke_video"           // vídeo da própria paródia (canal da Ameciclo)
  | "sung_video"              // vídeo da paródia cantada/gravada
  | "sung_audio"              // gravação cantada da própria paródia
  | "karaoke_audio"           // áudio de karaokê da música de referência
  | "instrumental"            // base instrumental da música de referência
  | "original_audio"          // gravação original da música de referência
  | "reference_video"         // link da música de referência (YouTube)
  | "reference_karaoke_video" // link de karaokê/playback da referência (YouTube)
  | "timed_lyrics"            // letra sincronizada (LRC etc.)
  | "kary_project"            // projeto editável/importável no Kary (.kary)
  | "cover"                   // capa/ilustração
  | "other";

type RightsStatus = "cleared" | "pending" | "unclear" | "restricted";

interface CatalogAsset {
  type: AssetType;
  provider: "youtube" | "github" | "external";
  title?: string;            // ex.: "Karaokê (YouTube)"
  url?: string;              // URL pública (YouTube, raw.githubusercontent, …)
  path?: string;             // caminho no repositório (provider github)
  allowPlayback: boolean;    // exibir player no site
  allowDownload: boolean;    // exibir botão de download
  rightsStatus: RightsStatus;
  notes?: string;            // nota editorial/autoral (não vai ao site se sensível)
}

interface CatalogEntry {
  catalogId: string;         // identificador permanente entre Kary/GitHub/Strapi
  title: string;             // título da paródia
  slug: string;              // URL: /p/<slug>
  originalTitle: string;     // música original
  originalArtist?: string;
  originalComposers?: string;
  authors?: string;          // autoria da paródia (texto livre)
  lyrics?: string;           // letra completa ou parcial
  description?: string;      // história/contexto
  themes?: string[];         // ex.: ["infraestrutura", "motorista"]
  createdDate?: string;      // ano ou data ISO quando conhecida
  lyricsStatus: LyricsStatus;
  catalogSource?: {          // rastreabilidade com o catálogo histórico
    section: "synchronized" | "unsynchronized" | "duplicate" | "incomplete";
    page?: number;
  };
  assets: CatalogAsset[];
}
```

Regras:

- O site só renderiza um asset se `allowPlayback === true` **e** `rightsStatus === "cleared"`. Download exige adicionalmente `allowDownload === true`. Asset `restricted` nunca é listado no agregado público.
- A interface separa o vídeo/gravação da própria paródia (`karaoke_video`, `sung_video`, `sung_audio`) dos links da música de referência (`reference_video`) e do karaokê/playback da referência (`reference_karaoke_video`), além dos arquivos do acervo (`cover`, `timed_lyrics`, `kary_project`).
- Mapeamento das seções do DOCX → ficha: *sincronizadas* → `lyricsStatus: complete` + links de referência reclassificados; *não sincronizadas* → `complete` sem vídeo da paródia; *duplicatas* → ficha própria (versão alternativa) ou apontamento para a ficha principal, a decidir na curadoria; *incompletas* → `incomplete`.
- Os 59 vídeos da playlist da Ameciclo entram como `karaoke_video` nas fichas correspondentes (56 fichas, incluindo 3 novas criadas a partir dos assets: Pedalar, Dopamina e Caí na Vala).
- Autoria, data e artista original **não são obrigatórios** (muitas fichas antigas não têm esses dados).
- `catalog.json` deve validar contra `catalog.schema.json` no CI.

## 7. Importação do catálogo histórico

Pipeline em três passos, com revisão humana obrigatória:

1. **Conversão mecânica** — script `scripts/import-docx/` lê o DOCX e gera um intermediário (`import/*.md` ou JSON) com título, seção, autoria entre parênteses, links YouTube e letra.
2. **Revisão manual em lotes** — Daniel confere cada ficha (grafia, letra, links, autoria) e aprova a criação de `metadata.json`. Pendências do DOCX ("procura lá no youtube", originais desconhecidos, lacunas) viram itens da fila de curadoria (karaoke-03).
3. **Geração do catálogo** — `scripts/build-catalog.mjs` agrega os `metadata.json` em `catalog.json`, valida e detecta slugs/`catalogId` duplicados.

Fase 1 começa com um **seed de ~10 fichas reais revisadas** (ex.: Magrela/Aquarela, Não Leve a Mal/Bella Ciao, Anna Julia, Asa Branca…) e o restante entra em lotes.

## 8. Permissões, privacidade e direitos

- **Acervo público contém apenas mídia autorizada publicamente.** Arquivos restritos (ex.: áudio original, projetos com conteúdo protegido) ficam fora do catálogo público ou em repositório/armazenamento restrito, referenciados só por metadados mínimos.
- Mídia tocável no navegador pode tecnicamente ser copiada; `allowDownload` controla o botão e a curadoria decide o que entra.
- **YouTube pode remover conteúdo:** cada ficha mantém o link original; a verificação de links quebrados e a fila de melhorias são de karaoke-03. O site não tenta baixar do YouTube.
- Embeds usam `youtube-nocookie.com`. Nenhum rastreador novo, nenhuma PII de colaboradores publicada além do que já é público (autoria nas fichas).
- Licença/aviso de direitos do conteúdo (paródias são obras derivadas): **decisão editorial com Daniel**, exibida em `/sobre`.

## 9. Stack técnica e estrutura do repositório

Seguir os padrões do site da Ameciclo (`@ameciclo/web`) para facilitar uma possível integração futura:

- **TanStack Start** `~1.168.x` + React 18 + TypeScript strict + Vite, gerenciador **pnpm** (Node ≥ 20);
- Estilo: **Tailwind + Radix + lucide-react** (padrão `@ameciclo/ui`); nesta fase o site é standalone e não depende do workspace da Ameciclo;
- Busca: **fuse.js** client-side com destaque de trecho (padrão `react-highlighter-ts` já usado no site);
- Testes: **Vitest** + Testing Library (unit) e Playwright (fluxos e2e, como no Kary);
- CI: GitHub Actions — validar catálogo + lint + typecheck + testes + build;
- Deploy: **a decidir** (Cloudflare Workers/Pages, padrão institucional, ou GitHub Pages estático).

```
ki-karro-o-ke-acervo/
├── catalog.json               # agregado gerado (site consome)
├── catalog.schema.json        # JSON Schema
├── parodies/<slug>/
│   ├── metadata.json          # ficha — fonte de verdade
│   └── assets/                # arquivos autorizados (áudio, capa, LRC…)
├── scripts/
│   ├── build-catalog.mjs      # agrega + valida
│   └── import-docx/           # conversão do DOCX histórico
├── site/                      # app TanStack Start
├── docs/                      # PRD, checklist, decisões
└── .github/workflows/         # CI
```

Rotas do site: `/` (lista + busca), `/p/<slug>` (ficha), `/contribua`, `/sobre`.

## 10. Requisitos não-funcionais

- **Mobile-first** (uso principal em festas, no celular);
- **Acessibilidade:** semântica, contraste, navegação por teclado, `alt` em capas, legendas/letras como texto (nunca só imagem);
- **SEO:** SSR/prerender das fichas, `title`/`description`/OG por página, `sitemap.xml`;
- **Performance:** `catalog.json` enxuto (< ~500 KB), capas em WebP, embeds lazy-load;
- **Resiliência:** dados sem backend — o site funciona mesmo se a API do YouTube mudar (link de fallback para o vídeo).

## 11. Critérios de aceite (aceite da karaoke-02)

- **CA-01 Navegação:** lista → ficha → voltar funciona; filtros por situação/tema aplicam corretamente.
- **CA-02 Busca:** encontra por trecho da letra com acentos/caixa variados e destaca o trecho; busca vazia lista tudo.
- **CA-03 Versões:** duas fichas com o mesmo `originalTitle` (ex.: Aquarela/Magrela e Aquarela — versão 2) exibem cross-link entre si.
- **CA-04 Links externos:** embeds do YouTube renderizam; URLs de áudio do repositório funcionam; links externos com `rel="noopener"`.
- **CA-05 Permissões:** asset com `allowDownload: false` ou `rightsStatus !== "cleared"` não expõe player nem botão de download — coberto por teste automatizado.
- **CA-06 Dados:** `catalog.json` valida contra o schema; seed com ≥ 10 fichas reais revisadas.
- **CA-07 Qualidade:** lint, typecheck, testes e build passam no CI.

## 12. Riscos

| Risco | Mitigação |
|---|---|
| Direitos autorais (paródias = obras derivadas) | Curadoria de direitos com Daniel; publicar só o autorizado; aviso em `/sobre` |
| YouTube remover vídeos | Links originais nas fichas; verificação e fila de melhorias em karaoke-03 |
| Arquivos grandes no GitHub (> 100 MB) | Medir volume (karaoke-03); Git LFS se necessário; cópia local de segurança |
| Repositório privado impede reprodução direta (raw) | Decisão explícita de visibilidade (seção 13) |
| Catálogo grande importado com erros | Importação mecânica + revisão humana em lotes; nunca automática |

## 13. Decisões abertas (dono: Daniel)

**Decidido em 2026-12-21:**

- ✅ **Visibilidade do repositório:** público (contendo apenas mídia autorizada publicamente).
- ✅ **Hospedagem:** Cloudflare (padrão Ameciclo).

**Ainda abertas:**

1. **Domínio/subdomínio:** subdomínio próprio (ex.: `kikarrooke.ameciclo.org`) ou rota no site institucional.
2. **Página standalone vs. rota no `ameciclo`:** o site nasce standalone neste repositório; avaliar migração para o monorepo institucional depois.
3. **Links exatos de contribuição** (WhatsApp/Telegram/e-mail/GitHub/Kary) para a página `/contribua` — implementados com os contatos já públicos e os repositórios `dvalenca/ki-karro-o-ke-acervo` e `Ameciclo/kary-ki-karro-o-ke`; Daniel confirma URLs/transferência.
4. **Licença/aviso de direitos** exibido em `/sobre`.
5. **Grafia da marca:** padronizar "Ki-Karro-Okê" (o painel do plano de voo lista essa revisão como pendência).
6. **Transferir o repositório** para a org `Ameciclo` no GitHub.

## 14. Referências

- Conversa de definição (ChatGPT): `conversa ChatGPT.md` (arquivada fora do repositório em 2026-12-21) e registro de decisão em `~/code/plano_de_voo/registros/karaoke-01/decisao.md`
- Plano de voo: `~/code/plano_de_voo/projetos/karaoke.md`
- Catálogo histórico: `Catálogo - 2019. 08.12 - Ki Karro-o-kê_ - O Karaokê de paródias da Ameciclo.docx` (arquivado fora do repositório em 2026-12-21; fichas resultantes em `parodies/`)
- Playlist YouTube: `https://www.youtube.com/playlist?list=PLZs0o6dYBhuHc6qNo3iy9jn99_T8ek43Y` (59 vídeos)
- Editor Kary: `~/code/kary-ki-karro-o-ke` · Servidor de produção: `~/code/kary-ki-karro-o-ke/ki-karro-oke-server`
- Padrões do site: `~/code/ameciclo/apps/web` (TanStack Start, fuse.js, Tailwind/Radix)
