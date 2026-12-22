import { useEffect, useState } from 'react'
import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router'
import { Bike, Filter, Search, SearchX, Video } from 'lucide-react'

import { ParodyCard } from '#/components/ParodyCard'
import { Highlight } from '#/components/Highlight'
import type { LyricsStatus } from '#/lib/catalog'
import { getAllThemes, getCatalog, hasKaraokeVideo, searchCatalog } from '#/lib/catalog'

const STATUS_LABELS: Record<LyricsStatus, string> = {
  complete: 'Completas',
  incomplete: 'Incompletas',
  under_review: 'Em revisão',
}

type Search = {
  q?: string
  status?: LyricsStatus
  theme?: string
  video?: boolean
}

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): Search => {
    const q = typeof search.q === 'string' && search.q.trim() ? search.q.trim() : undefined
    const status: LyricsStatus | undefined =
      search.status === 'complete' ||
      search.status === 'incomplete' ||
      search.status === 'under_review'
        ? search.status
        : undefined
    const theme = typeof search.theme === 'string' && search.theme.trim() ? search.theme : undefined
    const video =
      search.video === true || search.video === 'true' ? true : undefined
    return { q, status, theme, video }
  },
  component: Home,
})

function Home() {
  const navigate = useNavigate({ from: Route.fullPath })
  const search = useSearch({ from: '/' })
  const entries = getCatalog()
  const themes = getAllThemes()

  const query = search.q?.trim() ?? ''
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
    if (search.theme && !(entry.themes ?? []).includes(search.theme)) return false
    if (search.video && !hasKaraokeVideo(entry)) return false
    return true
  })

  const hasFilters = Boolean(query || search.status || search.theme || search.video)

  /** Atualiza os critérios na URL, sem campos vazios. */
  function applySearch(patch: Partial<Search>) {
    const merged: Search = {
      q: search.q,
      status: search.status,
      theme: search.theme,
      video: search.video,
      ...patch,
    }
    const next: Search = {}
    if (merged.q?.trim()) next.q = merged.q.trim()
    if (merged.status) next.status = merged.status
    if (merged.theme) next.theme = merged.theme
    if (merged.video) next.video = true
    navigate({ to: '/', search: next })
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    applySearch({ q: queryInput.trim() || undefined })
  }

  const completeCount = entries.filter((e) => e.lyricsStatus === 'complete').length
  const videoCount = entries.filter((e) => hasKaraokeVideo(e)).length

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
          Letras, vídeos de karaokê e arquivos do acervo do Ki-Karro-Okê. Busque
          por título, música original, autoria, tema ou por um trecho da letra.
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
            <dt className="text-teal-100">Com vídeo de karaokê</dt>
            <dd className="text-xl font-bold">{videoCount}</dd>
          </div>
        </dl>
      </section>

      <form
        role="search"
        onSubmit={onSubmit}
        className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-xs sm:p-5"
        aria-label="Buscar e filtrar paródias"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="flex flex-1 items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 focus-within:border-ameciclo focus-within:ring-2 focus-within:ring-ameciclo/20">
            <Search className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
            <span className="sr-only">Buscar no catálogo</span>
            <input
              type="search"
              name="q"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Ex.: ciclovia, magrela, 'vai lá pra ciclovia'…"
              autoComplete="off"
              className="w-full bg-transparent text-sm outline-none"
            />
          </label>
          <button
            type="submit"
            className="rounded-lg bg-ameciclo px-4 py-2 text-sm font-semibold text-white transition hover:bg-ameciclo-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ameciclo"
          >
            Buscar
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 text-sm">
          <span className="inline-flex items-center gap-1.5 text-zinc-500">
            <Filter className="h-4 w-4" aria-hidden="true" />
            Filtrar:
          </span>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Situação da letra">
            <span className="text-zinc-500">Situação</span>
            {(['complete', 'incomplete', 'under_review'] as const).map((status) => {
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
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? 'border-ameciclo bg-ameciclo text-white'
                      : 'border-zinc-300 bg-white text-zinc-700 hover:border-ameciclo hover:text-ameciclo-dark'
                  }`}
                >
                  {STATUS_LABELS[status]}
                </button>
              )
            })}
          </div>

          <label className="flex items-center gap-2 text-zinc-700">
            <span className="text-zinc-500">Tema</span>
            <select
              name="theme"
              value={search.theme ?? ''}
              onChange={(e) =>
                applySearch({
                  q: queryInput.trim() || undefined,
                  theme: e.target.value || undefined,
                })
              }
              className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-700 focus:border-ameciclo focus:outline-none focus:ring-2 focus:ring-ameciclo/20"
            >
              <option value="">Todos</option>
              {themes.map((theme) => (
                <option key={theme} value={theme}>
                  {theme}
                </option>
              ))}
            </select>
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-zinc-700">
            <input
              type="checkbox"
              name="video"
              checked={search.video ?? false}
              onChange={(e) =>
                applySearch({
                  q: queryInput.trim() || undefined,
                  video: e.target.checked ? true : undefined,
                })
              }
              className="h-4 w-4 accent-ameciclo"
            />
            <Video className="h-4 w-4 text-ameciclo" aria-hidden="true" />
            Só com vídeo
          </label>

          {hasFilters ? (
            <button
              type="button"
              onClick={() => {
                setQueryInput('')
                navigate({ to: '/', search: {} })
              }}
              className="ml-auto text-xs font-semibold text-ameciclo underline underline-offset-2 hover:text-ameciclo-dark"
            >
              Limpar filtros
            </button>
          ) : null}
        </div>
      </form>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-zinc-300 bg-white py-14 text-zinc-500">
          <SearchX className="h-8 w-8" aria-hidden="true" />
          <p>Nenhuma paródia encontrada para essa busca.</p>
          <button
            type="button"
            onClick={() => {
              setQueryInput('')
              navigate({ to: '/', search: {} })
            }}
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
            {search.theme ? ` · tema: ${search.theme}` : ''}
            {search.video ? ' · com vídeo' : ''}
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
