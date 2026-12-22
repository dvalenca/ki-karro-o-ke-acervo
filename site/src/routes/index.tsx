import { useEffect, useState } from 'react'
import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router'
import { Bike, Filter, Headphones, Search, SearchX, Video, X } from 'lucide-react'

import { ParodyCard } from '#/components/ParodyCard'
import { Highlight } from '#/components/Highlight'
import type { LyricsStatus } from '#/lib/catalog'
import {
  getAllThemes,
  getCatalog,
  hasParodyRecording,
  hasParodyVideo,
  matchesThemes,
  parodyAudioAssets,
  searchCatalog,
  splitThemes,
} from '#/lib/catalog'

const STATUS_LABELS: Record<LyricsStatus, string> = {
  complete: 'Completas',
  incomplete: 'Incompletas',
  under_review: 'Em revisão',
}

const STATUSES: readonly LyricsStatus[] = [
  'complete',
  'incomplete',
  'under_review',
]

type Search = {
  q?: string
  status?: LyricsStatus
  /** Temas separados por vírgula (multi-seleção on/off). */
  theme?: string
  video?: boolean
  /** Somente paródias com gravação cantada no acervo. */
  gravada?: boolean
}

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): Search => {
    const q = typeof search.q === 'string' && search.q.trim() ? search.q.trim() : undefined
    const status: LyricsStatus | undefined = STATUSES.includes(
      search.status as LyricsStatus,
    )
      ? (search.status as LyricsStatus)
      : undefined
    const rawTheme = Array.isArray(search.theme)
      ? search.theme.filter((t): t is string => typeof t === 'string').join(',')
      : typeof search.theme === 'string'
        ? search.theme
        : ''
    const availableThemes = new Set(getAllThemes())
    const themes = splitThemes(rawTheme)
      .filter((theme) => availableThemes.has(theme))
      .sort((a, b) => a.localeCompare(b, 'pt-BR'))
    const theme = themes.length > 0 ? themes.join(',') : undefined
    const video = search.video === true || search.video === 'true' ? true : undefined
    const gravada =
      search.gravada === true || search.gravada === 'true' ? true : undefined
    return { q, status, theme, video, gravada }
  },
  component: Home,
})

const CHIP_BASE =
  'rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ameciclo'
const CHIP_ACTIVE = 'border-ameciclo bg-ameciclo text-white'
const CHIP_IDLE =
  'border-zinc-300 bg-white text-zinc-700 hover:border-ameciclo hover:text-ameciclo-dark'

function Home() {
  const navigate = useNavigate({ from: Route.fullPath })
  const search = useSearch({ from: '/' })
  const entries = getCatalog()
  const themes = getAllThemes()

  const query = search.q?.trim() ?? ''
  const selectedThemes = splitThemes(search.theme)
  const [queryInput, setQueryInput] = useState(query)

  // Mantém o campo de texto em sincronia com a URL (ex.: link compartilhado
  // ou botão "limpar filtros").
  useEffect(() => {
    setQueryInput(query)
  }, [query])

  const results = query ? searchCatalog(query) : []
  const matchedIds = new Set(results.map((r) => r.entry.catalogId))

  const filtered = entries.filter((entry) => {
    if (query && !matchedIds.has(entry.catalogId)) return false
    if (search.status && entry.lyricsStatus !== search.status) return false
    if (!matchesThemes(entry, selectedThemes)) return false
    if (search.video && !hasParodyVideo(entry)) return false
    if (search.gravada && !hasParodyRecording(entry)) return false
    return true
  })

  const hasFilters = Boolean(
    query || search.status || selectedThemes.length || search.video || search.gravada,
  )

  /** Atualiza os critérios na URL, sem campos vazios. */
  function applySearch(patch: Partial<Search>) {
    const merged: Search = {
      q: search.q,
      status: search.status,
      theme: search.theme,
      video: search.video,
      gravada: search.gravada,
      ...patch,
    }
    const next: Search = {}
    if (merged.q?.trim()) next.q = merged.q.trim()
    if (merged.status) next.status = merged.status
    if (merged.theme?.trim()) next.theme = merged.theme.trim()
    if (merged.video) next.video = true
    if (merged.gravada) next.gravada = true
    navigate({ to: '/', search: next })
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    applySearch({ q: queryInput.trim() || undefined })
  }

  function toggleTheme(theme: string) {
    const nextThemes = selectedThemes.includes(theme)
      ? selectedThemes.filter((t) => t !== theme)
      : [...selectedThemes, theme]
    nextThemes.sort((a, b) => a.localeCompare(b, 'pt-BR'))
    applySearch({
      q: queryInput.trim() || undefined,
      theme: nextThemes.length > 0 ? nextThemes.join(',') : undefined,
    })
  }

  function clearFilters() {
    setQueryInput('')
    navigate({ to: '/', search: {} })
  }

  const completeCount = entries.filter((e) => e.lyricsStatus === 'complete').length
  const videoCount = entries.filter((e) => hasParodyVideo(e)).length
  const recordingCount = entries.filter((e) => parodyAudioAssets(e).length > 0).length

  return (
    <div className="flex flex-col gap-6">
      <section className="relative overflow-hidden rounded-2xl bg-ameciclo px-6 py-8 text-white shadow-sm sm:px-8">
        <Bike
          className="pointer-events-none absolute -right-6 -top-6 h-40 w-40 text-white/10"
          aria-hidden="true"
        />
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-100">
          Ameciclo · Cultura da bicicleta
        </p>
        <h1 className="mt-2 max-w-2xl text-3xl font-extrabold leading-tight sm:text-4xl">
          O karaokê de paródias da Ameciclo
        </h1>
        <p className="mt-3 max-w-2xl text-teal-50">
          Letras, vídeos e gravações das paródias, além de links da música de
          referência e arquivos do acervo do Ki-Karro-Okê. Busque por título,
          música original, autoria, tema ou por um trecho da letra.
        </p>
        <dl className="mt-6 flex flex-wrap gap-3 text-sm">
          <div className="rounded-lg bg-white/15 px-3 py-2">
            <dt className="text-teal-100">Paródias no acervo</dt>
            <dd className="text-xl font-bold">{entries.length}</dd>
          </div>
          <div className="rounded-lg bg-white/15 px-3 py-2">
            <dt className="text-teal-100">Com letra completa</dt>
            <dd className="text-xl font-bold">{completeCount}</dd>
          </div>
          <div className="rounded-lg bg-white/15 px-3 py-2">
            <dt className="text-teal-100">Com vídeo da paródia</dt>
            <dd className="text-xl font-bold">{videoCount}</dd>
          </div>
          <div className="rounded-lg bg-white/15 px-3 py-2">
            <dt className="text-teal-100">Com paródia gravada</dt>
            <dd className="text-xl font-bold">{recordingCount}</dd>
          </div>
        </dl>
      </section>

      <form
        role="search"
        onSubmit={onSubmit}
        className="flex flex-col gap-5 rounded-xl border border-zinc-200 bg-white p-4 shadow-xs sm:p-5"
        aria-label="Buscar e filtrar paródias"
      >
        <div className="flex flex-col gap-2">
          <label
            htmlFor="busca-catalogo"
            className="text-xs font-bold uppercase tracking-wide text-zinc-500"
          >
            Buscar no catálogo
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                id="busca-catalogo"
                type="search"
                name="q"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Ex.: ciclovia, magrela ou um trecho da letra…"
                autoComplete="off"
                className="h-11 w-full rounded-lg border border-zinc-300 bg-white pl-9 pr-10 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-ameciclo focus:ring-2 focus:ring-ameciclo/20 [&::-webkit-search-cancel-button]:hidden"
              />
              {queryInput ? (
                <button
                  type="button"
                  onClick={() => {
                    setQueryInput('')
                    applySearch({ q: undefined })
                  }}
                  aria-label="Limpar busca"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 focus-visible:outline-2 focus-visible:outline-ameciclo"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-ameciclo px-5 text-sm font-semibold text-white transition hover:bg-ameciclo-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ameciclo"
            >
              <Search className="h-4 w-4 sm:hidden" aria-hidden="true" />
              Buscar
            </button>
          </div>
          <p className="text-xs text-zinc-500">
            Busca por título, música original, autoria, tema ou trecho da letra.
          </p>
        </div>

        <div className="flex flex-col gap-3 border-t border-zinc-100 pt-4 text-sm">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-zinc-500">
              <Filter className="h-4 w-4" aria-hidden="true" />
              Filtros
            </span>
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-auto text-xs font-semibold text-ameciclo underline underline-offset-2 hover:text-ameciclo-dark"
              >
                Limpar filtros
              </button>
            ) : null}
          </div>

          <div
            className="flex flex-wrap items-center gap-x-3 gap-y-2"
            role="group"
            aria-label="Situação da letra"
          >
            <span className="w-16 shrink-0 text-xs font-semibold text-zinc-500">
              Situação
            </span>
            <div className="flex flex-wrap gap-2">
              {STATUSES.map((status) => {
                const active = search.status === status
                return (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      applySearch({
                        q: queryInput.trim() || undefined,
                        status: active ? undefined : status,
                      })
                    }
                    className={`${CHIP_BASE} ${active ? CHIP_ACTIVE : CHIP_IDLE}`}
                  >
                    {STATUS_LABELS[status]}
                  </button>
                )
              })}
            </div>
          </div>

          <div
            className="flex flex-wrap items-start gap-x-3 gap-y-2"
            role="group"
            aria-label="Temas (múltipla seleção)"
          >
            <span className="w-16 shrink-0 pt-1.5 text-xs font-semibold text-zinc-500">
              Temas
            </span>
            <div className="flex flex-wrap gap-2">
              {themes.map((theme) => {
                const active = selectedThemes.includes(theme)
                return (
                  <button
                    key={theme}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTheme(theme)}
                    className={`${CHIP_BASE} capitalize ${active ? CHIP_ACTIVE : CHIP_IDLE}`}
                  >
                    {theme}
                  </button>
                )
              })}
            </div>
          </div>

          <div
            className="flex flex-wrap items-center gap-x-3 gap-y-2"
            role="group"
            aria-label="Mídias"
          >
            <span className="w-16 shrink-0 text-xs font-semibold text-zinc-500">
              Mídia
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={Boolean(search.video)}
                onClick={() =>
                  applySearch({
                    q: queryInput.trim() || undefined,
                    video: search.video ? undefined : true,
                  })
                }
                className={`inline-flex items-center gap-1.5 ${CHIP_BASE} ${
                  search.video ? CHIP_ACTIVE : CHIP_IDLE
                }`}
              >
                <Video className="h-3.5 w-3.5" aria-hidden="true" />
                Com vídeo da paródia
              </button>
              <button
                type="button"
                aria-pressed={Boolean(search.gravada)}
                onClick={() =>
                  applySearch({
                    q: queryInput.trim() || undefined,
                    gravada: search.gravada ? undefined : true,
                  })
                }
                className={`inline-flex items-center gap-1.5 ${CHIP_BASE} ${
                  search.gravada ? CHIP_ACTIVE : CHIP_IDLE
                }`}
              >
                <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
                Com paródia gravada
                {recordingCount > 0 ? (
                  <span className="opacity-70">({recordingCount})</span>
                ) : null}
              </button>
            </div>
          </div>
        </div>
      </form>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-zinc-300 bg-white py-14 text-zinc-500">
          <SearchX className="h-8 w-8" aria-hidden="true" />
          <p>Nenhuma paródia encontrada para essa busca.</p>
          <button
            type="button"
            onClick={clearFilters}
            className="text-sm font-semibold text-ameciclo underline hover:text-ameciclo-dark"
          >
            Ver o catálogo completo
          </button>
        </div>
      ) : (
        <>
          <p aria-live="polite" className="text-sm text-zinc-500">
            {filtered.length}{' '}
            {filtered.length === 1 ? 'paródia encontrada' : 'paródias encontradas'}
            {query ? ' para a sua busca' : ''}
            {search.status ? ` · situação: ${STATUS_LABELS[search.status].toLowerCase()}` : ''}
            {selectedThemes.length ? ` · temas: ${selectedThemes.join(', ')}` : ''}
            {search.video ? ' · com vídeo da paródia' : ''}
            {search.gravada ? ' · com paródia gravada' : ''}
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((entry) => {
              const match = results.find((r) => r.entry.catalogId === entry.catalogId)
              return (
                <div key={entry.catalogId} className="flex flex-col gap-2">
                  <ParodyCard entry={entry} />
                  {match && match.lyricsSegments.length > 0 ? (
                    <blockquote className="rounded-lg border-l-4 border-ameciclo bg-ameciclo-light px-3 py-2 text-sm text-zinc-700">
                      {match.lyricsSegments.map((seg, i) =>
                        seg.match ? (
                          <mark key={i} className="rounded bg-teal-200 px-0.5 text-zinc-900">
                            {seg.text}
                          </mark>
                        ) : (
                          <span key={i}>{seg.text}</span>
                        ),
                      )}
                    </blockquote>
                  ) : null}
                  {match ? (
                    <div className="text-sm text-zinc-600">
                      {match.fieldMatches.has('title') ? (
                        <span>
                          no título:{' '}
                          <Highlight
                            text={entry.title}
                            indices={match.fieldMatches.get('title')}
                          />
                        </span>
                      ) : null}
                      {match.fieldMatches.has('originalTitle') ? (
                        <span>
                          {' '}
                          na música original:{' '}
                          <Highlight
                            text={entry.originalTitle}
                            indices={match.fieldMatches.get('originalTitle')}
                          />
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
