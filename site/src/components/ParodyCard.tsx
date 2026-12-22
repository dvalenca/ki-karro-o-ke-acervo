import { Link } from '@tanstack/react-router'
import { ArrowRight, Headphones, Music2, Video } from 'lucide-react'

import type { CatalogEntry } from '#/lib/catalog'
import {
  assetUrl,
  getCoverAsset,
  hasParodyVideo,
  parodyAudioAssets,
} from '#/lib/catalog'
import { StatusBadge } from '#/components/StatusBadge'

export function ParodyCard({ entry }: { entry: CatalogEntry }) {
  const cover = getCoverAsset(entry)
  const coverUrl = cover ? assetUrl(entry, cover) : undefined
  const hasVideo = hasParodyVideo(entry)
  const hasRecording = parodyAudioAssets(entry).length > 0

  return (
    <article className="h-full">
      <Link
        to="/p/$slug"
        params={{ slug: entry.slug }}
        className="group flex h-full flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-ameciclo/50 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ameciclo"
      >
        <div className="aspect-video w-full overflow-hidden bg-ameciclo-light">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-ameciclo-light to-teal-100">
              <Music2 className="h-10 w-10 text-ameciclo/40" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-bold leading-snug text-zinc-900 transition-colors group-hover:text-ameciclo">
              {entry.title}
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
                  className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs capitalize text-zinc-600"
                >
                  {theme}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-xs text-zinc-500">
            {hasVideo ? (
              <span className="inline-flex items-center gap-1 text-ameciclo-dark">
                <Video className="h-3.5 w-3.5" aria-hidden="true" /> Paródia em vídeo
              </span>
            ) : hasRecording ? (
              <span className="inline-flex items-center gap-1 text-ameciclo-dark">
                <Headphones className="h-3.5 w-3.5" aria-hidden="true" /> Paródia gravada
              </span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <Video className="h-3.5 w-3.5" aria-hidden="true" /> Sem vídeo ainda
              </span>
            )}
            <span className="inline-flex items-center gap-1 font-semibold text-ameciclo transition-colors group-hover:text-ameciclo-dark">
              Ver letra e mídias
              <ArrowRight
                className="h-3.5 w-3.5 transition group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </div>
        </div>
      </Link>
    </article>
  )
}
