import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { Music2, Users } from 'lucide-react'

import { PlayableAssets } from '#/components/PlayableAssets'
import { StatusBadge } from '#/components/StatusBadge'
import { getBySlug, relatedEntries } from '#/lib/catalog'

export const Route = createFileRoute('/p/$slug')({
  beforeLoad: ({ params }) => {
    const entry = getBySlug(params.slug)
    if (!entry) throw notFound()
  },
  head: ({ params }) => {
    const entry = getBySlug(params.slug)
    if (!entry) return {}
    return {
      meta: [
        { title: `${entry.title} · Ki-Karro-Okê` },
        {
          name: 'description',
          content: entry.description
            ? `${entry.description} Paródia de ${entry.originalTitle}.`
            : `Letra da paródia ${entry.title}, de ${entry.originalTitle}, no catálogo Ki-Karro-Okê.`,
        },
      ],
    }
  },
  notFoundComponent: NotFoundParody,
  component: ParodyPage,
})

function NotFoundParody() {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <h1 className="text-2xl font-bold text-zinc-800">Paródia não encontrada</h1>
      <p className="text-zinc-600">
        Essa ficha não existe no catálogo (ou ainda não foi importada do acervo histórico).
      </p>
      <Link to="/" className="text-ameciclo underline">
        Voltar ao catálogo
      </Link>
    </div>
  )
}

function ParodyPage() {
  const { slug } = Route.useParams()
  const entry = getBySlug(slug)
  if (!entry) return null

  const related = relatedEntries(entry)

  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <nav aria-label="Trilha" className="text-sm text-zinc-500">
          <Link to="/" className="text-ameciclo hover:underline">
            Catálogo
          </Link>
          <span aria-hidden="true"> / </span>
          <span>{entry.title}</span>
        </nav>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold text-ameciclo-dark">{entry.title}</h1>
          <StatusBadge status={entry.lyricsStatus} />
        </div>
        <p className="text-zinc-600">
          <Music2 className="mr-1 inline h-4 w-4" aria-hidden="true" />
          Música original: <strong>{entry.originalTitle}</strong>
          {entry.originalArtist ? ` · ${entry.originalArtist}` : ''}
        </p>
        {entry.authors ? (
          <p className="text-sm text-zinc-600">
            <Users className="mr-1 inline h-4 w-4" aria-hidden="true" />
            {entry.authors}
          </p>
        ) : null}
        {entry.themes && entry.themes.length > 0 ? (
          <ul className="flex flex-wrap gap-1" aria-label="Temas">
            {entry.themes.map((theme) => (
              <li
                key={theme}
                className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs text-zinc-600"
              >
                {theme}
              </li>
            ))}
          </ul>
        ) : null}
        {entry.description ? (
          <p className="max-w-prose text-sm text-zinc-600">{entry.description}</p>
        ) : null}
      </header>

      <section aria-labelledby="letra-titulo" className="flex flex-col gap-2">
        <h2 id="letra-titulo" className="text-xl font-semibold text-zinc-900">
          Letra
        </h2>
        {entry.lyrics ? (
          <pre className="max-w-prose whitespace-pre-wrap rounded-lg border border-zinc-200 bg-white p-5 font-sans text-[0.95rem] leading-relaxed text-zinc-800">
            {entry.lyrics}
          </pre>
        ) : (
          <p className="text-sm text-zinc-500">Letra ainda não publicada.</p>
        )}
      </section>

      <section aria-labelledby="midias-titulo" className="flex flex-col gap-2">
        <h2 id="midias-titulo" className="text-xl font-semibold text-zinc-900">
          Mídias
        </h2>
        <PlayableAssets entry={entry} />
      </section>

      {related.length > 0 ? (
        <section aria-labelledby="versoes-titulo" className="flex flex-col gap-2">
          <h2 id="versoes-titulo" className="text-xl font-semibold text-zinc-900">
            Outras versões desta música
          </h2>
          <ul className="flex flex-col gap-2">
            {related.map((r) => (
              <li key={r.catalogId}>
                <Link
                  to="/p/$slug"
                  params={{ slug: r.slug }}
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm hover:border-ameciclo/40"
                >
                  {r.title}
                  <StatusBadge status={r.lyricsStatus} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <footer className="border-t border-zinc-200 pt-3 text-xs text-zinc-500">
        <p>
          Esta ficha faz parte do acervo do Ki-Karro-Okê, mantido no GitHub e
          revisado por pessoas da Ameciclo. Viu um erro ou uma letra incompleta?{' '}
          <Link to="/contribua" className="text-ameciclo underline">
            Contribua com uma correção
          </Link>
          .
        </p>
      </footer>
    </article>
  )
}
