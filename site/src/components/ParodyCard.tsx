import { Link } from '@tanstack/react-router'
import { Music2, Video } from 'lucide-react'

import type { CatalogEntry } from '#/lib/catalog'
import { hasKaraokeVideo } from '#/lib/catalog'
import { StatusBadge } from '#/components/StatusBadge'

export function ParodyCard({ entry }: { entry: CatalogEntry }) {
  return (
    <article className="flex flex-col rounded-lg border border-zinc-200 bg-white p-4 shadow-sm transition hover:border-green-300 hover:shadow">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg font-semibold leading-snug">
          <Link
            to="/p/$slug"
            params={{ slug: entry.slug }}
            className="text-zinc-900 hover:text-green-700 hover:underline"
          >
            {entry.title}
          </Link>
        </h2>
        <StatusBadge status={entry.lyricsStatus} />
      </div>
      <p className="mt-1 text-sm text-zinc-600">
        <Music2 className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
        {entry.originalTitle}
        {entry.originalArtist ? ` · ${entry.originalArtist}` : ''}
      </p>
      {entry.authors ? (
        <p className="mt-0.5 text-xs text-zinc-500">{entry.authors}</p>
      ) : null}
      {entry.themes && entry.themes.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-1" aria-label="Temas">
          {entry.themes.map((theme) => (
            <li
              key={theme}
              className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700"
            >
              {theme}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-3 flex items-center gap-3 text-xs text-zinc-500">
        {hasKaraokeVideo(entry) ? (
          <span className="inline-flex items-center gap-1">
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
          className="font-medium text-green-700 hover:underline"
        >
          Ver letra e mídias →
        </Link>
      </div>
    </article>
  )
}
