# Checklist — Ki-Karro-Okê: catálogo público (karaoke-02)

Acompanha o [PRD](./PRD.md). Status: `[ ]` não iniciado · `[~]` em andamento · `[x]` concluído.
Última atualização: 2026-12-21.

## F0 · Governança e decisões

| ID | Tarefa | Quem | Ref. PRD | Status |
|---|---|---|---|---|
| F0-01 | Registrar decisão da karaoke-01 no painel (`registros/karaoke-01/decisao.md` → `controle.py done karaoke-01`) | Daniel | §3 | [x] 2026-12-21 |
| F0-02 | Iniciar a etapa no painel: `controle.py start karaoke-02` | Agente | — | [x] 2026-12-21 |
| F0-03 | Responder decisões abertas: visibilidade do repo e hospedagem decididas (público, Cloudflare); faltam links de contribuição, licença/aviso, grafia | Daniel | §13 | [~] |

## F1 · Estrutura do repositório

| ID | Tarefa | Quem | Ref. PRD | Status |
|---|---|---|---|---|
| F1-01 | Confirmar LICENSE e criar `.gitignore` (ignorar mídias grandes/restritas) | Agente | §9 | [x] |
| F1-02 | Scaffold do app em `site/` com TanStack Start + pnpm + TypeScript strict | Agente | §9 | [x] TanStack Start 1.170.1 + React 19 |
| F1-03 | Configurar lint/typecheck/format (seguir padrão `@ameciclo/web`) | Agente | §9 | [x] |
| F1-04 | README com fluxo de contribuição de fichas (criar `metadata.json` + rodar script) | Agente | RF-12 | [x] |

## F2 · Modelo de dados

| ID | Tarefa | Quem | Ref. PRD | Status |
|---|---|---|---|---|
| F2-01 | Escrever `catalog.schema.json` (JSON Schema do `CatalogEntry`/`CatalogAsset`) | Agente | §6 | [x] |
| F2-02 | Criar ficha de exemplo `parodies/<slug>/metadata.json` | Agente | §6 | [x] 8 fichas reais |
| F2-03 | Script `scripts/build-catalog.mjs`: agrega fichas → `catalog.json`, valida, detecta duplicatas | Agente | §6, §7 | [x] |
| F2-04 | Seed de ≥ 10 fichas reais revisadas (Magrela, Não Leve a Mal, Anna Julia, Asa Branca…) | Daniel + Agente | §7, CA-06 | [~] 100 fichas (8 seed + 89 DOCX + 3 novas de assets); falta revisão final de Daniel |

## F3 · Importação do catálogo histórico

| ID | Tarefa | Quem | Ref. PRD | Status |
|---|---|---|---|---|
| F3-01 | Script `scripts/import-docx/`: DOCX → intermediário estruturado (título, seção, autoria, links, letra) | Agente | §7 | [x] `parse_catalogo.py` (títulos/autoria/links/letras; rodapé e manual removidos) |
| F3-02 | Converter o DOCX completo (~96 fichas) para revisão, sem criar fichas ainda | Agente | §7 | [x] 97 fichas em `parodies/<slug>/metadata.json`; DOCX e intermediário arquivados fora do Git em 2026-12-21 |
| F3-03 | Revisar e aprovar fichas em lotes (contínuo); registrar pendências do DOCX na fila da karaoke-03 | Daniel | §7 | [ ] |

## F4 · Páginas do site

| ID | Tarefa | Quem | Ref. PRD | Status |
|---|---|---|---|---|
| F4-01 | Rota `/`: lista + filtros (situação, temas em chips multi-seleção on/off, mídia: vídeo da paródia e/ou paródia gravada) | Agente | RF-01 | [x] chips de temas (`theme=a,b`, OU) e de mídia (`video=true`, `gravada=true`); 17 com paródia gravada; estado vazio |
| F4-02 | Rota `/p/<slug>`: ficha completa (original, autoria, temas, descrição, situação, letra, capa) | Agente | RF-03 | [x] capa WebP no topo; temas linkam para o filtro |
| F4-03 | Busca com normalização (fuse.js) + destaque do trecho na letra | Agente | RF-02 | [x] campo redesenhado com rótulo, botão limpar e layout consistente |
| F4-04 | Cross-link de versões alternativas por `originalTitle` | Agente | RF-07, CA-03 | [x] |
| F4-05 | Página `/contribua` (WhatsApp/Telegram de contato `@ameciclo_info`/e-mail + GitHub + Kary Karaokê, com instruções de PR/fichas e importação do acervo) | Agente | RF-08 | [x] 5 canais; Telegram de contato corrigido para `t.me/ameciclo_info` (`t.me/ameciclo` é a página); links para issues/PR e README |
| F4-06 | Página `/sobre` (projeto, créditos, aviso de direitos) | Agente | RF-09 | [x] |
| F4-07 | Embeds YouTube (youtube-nocookie), player de áudio do repo, download condicional | Agente | RF-04/05/06 | [x] vídeo da paródia, áudio `sung_audio`, LRC/Kary com download; links de referência separados |
| F4-08 | SEO: meta por página, OG, `sitemap.xml` | Agente | §10 | [x] metas por página + `/sitemap.xml` dinâmico (103 URLs) |
| F4-09 | Acessibilidade e mobile-first (revisão manual + testes) | Agente | §10 | [x] skip link, `aria-current`, foco visível, cards inteiros clicáveis, overflow mobile 390px OK |
| F4-10 | Feedback: diferenciar links da paródia × referência × karaokê da referência; card inteiro clicável | Agente | RF-01/03 | [x] 26 links de karaokê da referência + 6 de música original; 19 indisponíveis ocultos; 59 vídeos da playlist como `karaoke_video` |

## F5 · Qualidade e testes

| ID | Tarefa | Quem | Ref. PRD | Status |
|---|---|---|---|---|
| F5-01 | Testes unit: validação do catálogo, busca normalizada, permissões (CA-05), tipos de mídia/links e temas | Agente | CA-05/06 | [x] 30 testes (vitest + testing-library) |
| F5-02 | Testes e2e (Playwright): fluxo lista → ficha → busca → temas → card → contribua (CA-01/02/04) | Agente | CA-01/02/04 | [x] fluxo verificado com Playwright em 2026-12-21 (sem script versionado/CI) |
| F5-03 | CI: validar catálogo + lint + typecheck + testes + build | Agente | CA-07 | [x] workflow criado; primeira execução depende do push ao GitHub |

## F6 · Deploy

| ID | Tarefa | Quem | Ref. PRD | Status |
|---|---|---|---|---|
| F6-01 | Definir hospedagem (Cloudflare × GitHub Pages) e domínio/subdomínio | Daniel | §13.2 | [x] Cloudflare decidido; domínio pendente |
| F6-02 | Pipeline de deploy + preview por PR | Agente | §9 | [ ] |
| F6-03 | Publicar e validar no domínio definitivo | Agente | — | [ ] |

## F7 · Registros no plano de voo

| ID | Tarefa | Quem | Ref. | Status |
|---|---|---|---|---|
| F7-01 | Relatório da karaoke-02 em `registros/karaoke-02/` (fatos, testes, pendências) | Agente | protocolo | [x] `registros/karaoke-02/relatorio.md` |
| F7-02 | Checkpoints no painel a cada subentrega; `done` com evidência dos critérios | Agente | protocolo | [~] checkpoints parciais; etapa segue `running` aguardando revisão/deploy |

## F8 · Curadoria (karaoke-03, depois desta etapa)

| ID | Tarefa | Quem | Ref. PRD | Status |
|---|---|---|---|---|
| F8-01 | Cruzar playlist do YouTube (59 vídeos) × catálogo (100 fichas) e identificar órfãos/duplicatas | Agente | §1 | [x] 59 vídeos → 56 fichas (0 órfãos; 3 fichas novas criadas); 3 fichas com 2 gravações; 44 fichas sem vídeo |
| F8-02 | Medir volume dos assets (decisão Git LFS) e gerar inventário de mídias/versões | Agente | §12 | [x] 59/59 baixados (0,94 GiB) + 2 pastas de assets (668 MB brutos); `docs/inventario-midias.json` e `docs/inventario-assets.json`; pastas brutas fora do Git |
| F8-03 | Fila de letras/vídeos a melhorar + checklist de upload manual (nada automático) | Agente + Daniel | §8 | [~] 19 links históricos indisponíveis mapeados; 26 links de karaokê/playback e 6 de referência verificados; revisão editorial pendente |
| F8-04 | Categorizar assets recebidos (capas, letras MD, `.kleproj`, karaokês/instrumentais, 17 gravadas) e inserir nas fichas | Agente | §6/§8 | [x] 24 capas WebP, 18 `.kary` + LRC, 17 `sung_audio` públicos; 64 áudios de referência pendentes locais |
