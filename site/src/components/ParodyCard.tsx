import { Link } from '@tanstack/react-router'
import { ArrowRight, Music2, Video } from 'lucide-react'

import type { CatalogEntry } from '#/lib/catalog'
import { hasKaraokeVideo } from '#/lib/catalog'
import { StatusBadge } from '#/components/StatusBadge'

export function ParodyCard({ entry }: { entry: CatalogEntry }) {
  return (
    <article className="group flex h-full flex-col rounded-xl border border-zinc-200 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-ameciclo/50 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-bold leading-snug text-zinc-900">
          <Link
            to="/p/$slug"
            params={{ slug: entry.slug }}
            className="hover:text-ameciclo hover:underline"
          >
            {entry.title}
          </Link>
        </h2>
        <StatusBadge status={entry.lyricsStatus} />
      </div>
      <p className="mt-1.5 text-sm text-zinc-600">
        <Music2 className="mr-1 inline h-3.5 w-3.5 text-ameciclo" aria-hidden="true" />
        Original: <span className="font-medium text-zinc-700">{entry.originalTitle}</span>
        {entry.originalArtist ? ` · ${entry.originalArtist}` : ''}
      </p>
      {entry.authors ? (
        <p className="mt-1 text-xs text-zinc-500">{entry.authors}</p>
      ) : null}
      {entry.themes && entry.themes.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Temas">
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
      <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-xs text-zinc-500">
        {hasKaraokeVideo(entry) ? (
          <span className="inline-flex items-center gap-1 text-ameciclo-dark">
            <Video className="h-3.5 w-3.5" aria-hidden="true" /> Tem karaokê
          </span>
        ) : (
          <span className="inline-flex items-center gap-1">
            <Video className="h-3.5 w-3.5" aria-hidden="true" /> Sem vídeo ainda
          </span>
        )}
        <Link
          to="/p/$slug"
          params={{ slug: entry.slug }}
          className="inline-flex items-center gap-1 font-semibold text-ameciclo hover:text-ameciclo-dark hover:underline"
        >
          Ver letra e mídias
          <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}
