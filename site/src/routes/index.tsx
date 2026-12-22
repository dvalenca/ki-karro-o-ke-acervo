import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router'
import { SearchX, Video } from 'lucide-react'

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
    const theme = typeof search.theme === 'string' ? search.theme : undefined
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
  const results = query ? searchCatalog(query) : []
  const matchedIds = new Set(results.map((r) => r.entry.catalogId))

  const filtered = entries.filter((entry) => {
    if (query && !matchedIds.has(entry.catalogId)) return false
    if (search.status && entry.lyricsStatus !== search.status) return false
    if (search.theme && !(entry.themes ?? []).includes(search.theme)) return false
    if (search.video && !hasKaraokeVideo(entry)) return false
    return true
  })

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const q = String(fd.get('q') ?? '')
    const statusRaw = String(fd.get('status') ?? '')
    const themeRaw = String(fd.get('theme') ?? '')
    navigate({
      to: '/',
      search: {
        q: q.trim() || undefined,
        status:
          statusRaw === 'complete' || statusRaw === 'incomplete' || statusRaw === 'under_review'
            ? statusRaw
            : undefined,
        theme: themeRaw || undefined,
        video: fd.get('video') === 'on' ? true : undefined,
      },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="catalogo-titulo">
        <h1 id="catalogo-titulo" className="text-3xl font-bold text-green-900">
          O karaokê de paródias da Ameciclo
        </h1>
        <p className="mt-1 text-zinc-600">
          {entries.length} paródias no catálogo. Busque por título, música
          original, autoria, tema ou por um trecho da letra.
        </p>
      </section>

      <form role="search" onSubmit={onSubmit} className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex flex-1 items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 focus-within:border-green-600">
            <span className="sr-only">Buscar no catálogo</span>
            <input
              type="search"
              name="q"
              defaultValue={search.q}
              placeholder="Ex.: ciclovia, magrela, 'vai lá pra ciclovia'…"
              autoComplete="off"
              className="w-full bg-transparent text-sm outline-none"
            />
            <button
              type="submit"
              className="rounded-md bg-green-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-800"
            >
              Buscar
            </button>
          </label>
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="checkbox"
              name="video"
              defaultChecked={search.video}
              className="h-4 w-4 accent-green-700"
            />
            <Video className="h-4 w-4" aria-hidden="true" />
            Só com vídeo
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-zinc-500">Situação:</span>
          {(['complete', 'incomplete', 'under_review'] as const).map((status) => (
            <button
              key={status}
              type="submit"
              name="status"
              value={status}
              className={`rounded-full border px-3 py-1 ${
                search.status === status
                  ? 'border-green-700 bg-green-700 text-white'
                  : 'border-zinc-300 bg-white text-zinc-700 hover:border-green-600'
              }`}
            >
              {STATUS_LABELS[status]}
            </button>
          ))}
          <span className="ml-3 text-zinc-500">Tema:</span>
          <label className="sr-only" htmlFor="tema">
            Filtrar por tema
          </label>
          <select
            id="tema"
            name="theme"
            defaultValue={search.theme ?? ''}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1"
          >
            <option value="">Todos</option>
            {themes.map((theme) => (
              <option key={theme} value={theme}>
                {theme}
              </option>
            ))}
          </select>
          {(search.q || search.status || search.theme || search.video) && (
            <a href="/" className="ml-1 text-green-700 underline">
              Limpar filtros
            </a>
          )}
        </div>
      </form>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-zinc-300 py-12 text-zinc-500">
          <SearchX className="h-8 w-8" aria-hidden="true" />
          <p>Nenhuma paródia encontrada para essa busca.</p>
          <a href="/" className="text-green-700 underline">
            Ver o catálogo completo
          </a>
        </div>
      ) : (
        <>
          <p aria-live="polite" className="text-sm text-zinc-500">
            {filtered.length}{' '}
            {filtered.length === 1 ? 'paródia encontrada' : 'paródias encontradas'}
            {query ? ' para a sua busca' : ''}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {filtered.map((entry) => {
              const match = results.find((r) => r.entry.catalogId === entry.catalogId)
              return (
                <div key={entry.catalogId} className="flex flex-col gap-2">
                  <ParodyCard entry={entry} />
                  {match && match.lyricsSegments.length > 0 ? (
                    <blockquote className="rounded-lg border-l-4 border-green-300 bg-green-50 px-3 py-2 text-sm text-zinc-700">
                      {match.lyricsSegments.map((seg, i) =>
                        seg.match ? (
                          <mark key={i} className="rounded bg-green-200 px-0.5">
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
