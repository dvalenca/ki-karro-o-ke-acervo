import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { Music2, Users } from 'lucide-react'

import { AcervoFiles, ParodyMedia, ReferenceMedia } from '#/components/PlayableAssets'
import { StatusBadge } from '#/components/StatusBadge'
import {
  acervoFileAssets,
  assetUrl,
  getBySlug,
  getCoverAsset,
  referenceAssets,
  relatedEntries,
} from '#/lib/catalog'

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
  const cover = getCoverAsset(entry)
  const coverUrl = cover ? assetUrl(entry, cover) : undefined
  const hasReference = referenceAssets(entry).length > 0
  const hasFiles = acervoFileAssets(entry).length > 0

  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <nav aria-label="Trilha" className="text-sm text-zinc-500">
          <Link to="/" className="text-ameciclo hover:underline">
            Catálogo
          </Link>
          <span aria-hidden="true"> / </span>
          <span>{entry.title}</span>
        </nav>

        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_20rem] md:items-start">
          <div className="flex flex-col gap-2">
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
              <ul className="flex flex-wrap gap-1.5" aria-label="Temas">
                {entry.themes.map((theme) => (
                  <li key={theme}>
                    <Link
                      to="/"
                      search={{ theme }}
                      className="inline-block rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs capitalize text-zinc-600 transition hover:border-ameciclo hover:text-ameciclo-dark"
                    >
                      {theme}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
            {entry.description ? (
              <p className="max-w-prose text-sm text-zinc-600">{entry.description}</p>
            ) : null}
          </div>

          {coverUrl ? (
            <img
              src={coverUrl}
              alt={`Capa da paródia ${entry.title}`}
              className="aspect-video w-full rounded-xl border border-zinc-200 bg-ameciclo-light object-cover shadow-xs"
            />
          ) : null}
        </div>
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

      <section aria-labelledby="midias-titulo" className="flex flex-col gap-3">
        <h2 id="midias-titulo" className="text-xl font-semibold text-zinc-900">
          Vídeo e gravação da paródia
        </h2>
        <ParodyMedia entry={entry} />
      </section>

      {hasReference ? (
        <section aria-labelledby="referencia-titulo" className="flex flex-col gap-3">
          <div>
            <h2 id="referencia-titulo" className="text-xl font-semibold text-zinc-900">
              Música de referência
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Links para a música original que inspirou a paródia e, quando
              disponível, para a versão karaokê/playback da referência.
            </p>
          </div>
          <ReferenceMedia entry={entry} />
        </section>
      ) : null}

      {hasFiles ? (
        <section aria-labelledby="arquivos-titulo" className="flex flex-col gap-3">
          <div>
            <h2 id="arquivos-titulo" className="text-xl font-semibold text-zinc-900">
              Arquivos do acervo
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Baixe a letra sincronizada (LRC) ou o projeto para abrir no editor Kary.
            </p>
          </div>
          <AcervoFiles entry={entry} />
        </section>
      ) : null}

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
