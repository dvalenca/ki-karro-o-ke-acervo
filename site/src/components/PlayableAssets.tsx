import {
  Download,
  ExternalLink,
  FileMusic,
  FileText,
  Headphones,
  Link2,
  Mic2,
  Music2,
  Video,
} from 'lucide-react'

import type { AssetType, CatalogAsset, CatalogEntry } from '#/lib/catalog'
import {
  acervoFileAssets,
  assetUrl,
  parodyAudioAssets,
  parodyVideoAssets,
  referenceAssets,
} from '#/lib/catalog'
import { YouTubeEmbed } from '#/components/YouTubeEmbed'

const REFERENCE_HINTS: Partial<Record<AssetType, string>> = {
  reference_video: 'Vídeo da música original',
  reference_karaoke_video: 'Versão karaokê/playback da música original',
  original_audio: 'Áudio da música de referência',
  karaoke_audio: 'Karaokê da música de referência',
  instrumental: 'Base instrumental da música de referência',
  other: 'Link do catálogo histórico',
}

function DownloadButton({
  entry,
  asset,
}: {
  entry: CatalogEntry
  asset: CatalogAsset
}) {
  const href = assetUrl(entry, asset)
  if (!href) return null
  return (
    <a
      href={href}
      download
      rel="noopener noreferrer"
      className="inline-flex shrink-0 items-center gap-1 rounded-md bg-ameciclo px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-ameciclo-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ameciclo"
    >
      <Download className="h-3.5 w-3.5" aria-hidden="true" />
      Baixar
    </a>
  )
}

function AudioPlayer({
  entry,
  asset,
}: {
  entry: CatalogEntry
  asset: CatalogAsset
}) {
  const src = assetUrl(entry, asset)
  if (!src) return null
  return (
    <audio controls preload="none" className="w-full">
      <source src={src} />
      Seu navegador não suporta áudio.{' '}
      <a href={src} rel="noopener noreferrer" className="text-ameciclo underline">
        Abrir o arquivo ↗
      </a>
    </audio>
  )
}

/** Vídeo(s) e gravação(ões) cantada(s) da própria paródia. */
export function ParodyMedia({ entry }: { entry: CatalogEntry }) {
  const videos = parodyVideoAssets(entry)
  const audios = parodyAudioAssets(entry)

  if (videos.length === 0 && audios.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        Ainda não há vídeo ou gravação desta paródia no acervo.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      {videos.map((asset, index) => {
        const href = assetUrl(entry, asset)
        return (
          <figure
            key={`${asset.type}-${asset.url ?? index}`}
            className="flex flex-col gap-2"
          >
            <figcaption className="flex items-center gap-1.5 text-sm font-semibold text-zinc-800">
              <Video className="h-4 w-4 text-ameciclo" aria-hidden="true" />
              {asset.title ?? 'Paródia em vídeo'}
            </figcaption>
            {asset.url ? (
              <YouTubeEmbed
                url={asset.url}
                title={asset.title ?? `Vídeo da paródia ${entry.title}`}
              />
            ) : href ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-ameciclo underline"
              >
                Assistir ao vídeo ↗
              </a>
            ) : null}
          </figure>
        )
      })}

      {audios.map((asset, index) => (
        <div
          key={`${asset.type}-${asset.path ?? index}`}
          className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-800">
              <Headphones className="h-4 w-4 text-ameciclo" aria-hidden="true" />
              {asset.title ?? 'Paródia gravada'}
            </span>
            {asset.allowDownload ? (
              <DownloadButton entry={entry} asset={asset} />
            ) : null}
          </div>
          <AudioPlayer entry={entry} asset={asset} />
        </div>
      ))}
    </div>
  )
}

/** Links/áudios da música de referência e do karaokê da referência. */
export function ReferenceMedia({ entry }: { entry: CatalogEntry }) {
  const assets = referenceAssets(entry)
  if (assets.length === 0) return null

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {assets.map((asset, index) => {
        const href = assetUrl(entry, asset)
        const isAudio =
          asset.type === 'karaoke_audio' ||
          asset.type === 'instrumental' ||
          asset.type === 'original_audio'
        const hint = REFERENCE_HINTS[asset.type]
        const Icon =
          asset.type === 'reference_karaoke_video'
            ? Mic2
            : isAudio
              ? Headphones
              : asset.type === 'reference_video'
                ? Music2
                : Link2

        if (isAudio && href) {
          return (
            <li
              key={`${asset.type}-${asset.path ?? index}`}
              className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-800">
                  <Icon className="h-4 w-4 text-ameciclo" aria-hidden="true" />
                  {asset.title ?? 'Áudio da referência'}
                </span>
                {asset.allowDownload ? (
                  <DownloadButton entry={entry} asset={asset} />
                ) : null}
              </div>
              {hint ? <p className="text-xs text-zinc-500">{hint}</p> : null}
              <AudioPlayer entry={entry} asset={asset} />
            </li>
          )
        }

        if (!href) return null
        return (
          <li key={`${asset.type}-${asset.url ?? index}`}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-full items-start gap-2.5 rounded-lg border border-zinc-200 bg-white p-3 transition hover:border-ameciclo/50 hover:bg-ameciclo-light/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ameciclo"
            >
              <Icon
                className="mt-0.5 h-4 w-4 shrink-0 text-ameciclo"
                aria-hidden="true"
              />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-medium leading-snug text-zinc-800">
                  {asset.title ?? 'Link da referência'}
                </span>
                {hint ? (
                  <span className="text-xs text-zinc-500">{hint}</span>
                ) : null}
              </span>
              <ExternalLink
                className="ml-auto h-3.5 w-3.5 shrink-0 text-zinc-400"
                aria-hidden="true"
              />
            </a>
          </li>
        )
      })}
    </ul>
  )
}

const FILE_HINTS: Partial<Record<AssetType, string>> = {
  timed_lyrics: 'Letra sincronizada para karaokê (formato LRC)',
  kary_project: 'Projeto importável no editor Kary (letra sincronizada)',
}

/** Arquivos do acervo para download: letra sincronizada e projeto do Kary. */
export function AcervoFiles({ entry }: { entry: CatalogEntry }) {
  const assets = acervoFileAssets(entry)
  if (assets.length === 0) return null

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {assets.map((asset, index) => {
        const href = assetUrl(entry, asset)
        const Icon =
          asset.type === 'kary_project'
            ? FileMusic
            : asset.type === 'timed_lyrics'
              ? FileText
              : FileText
        return (
          <li
            key={`${asset.type}-${asset.path ?? index}`}
            className="flex items-start justify-between gap-3 rounded-lg border border-zinc-200 bg-white p-3"
          >
            <div className="flex min-w-0 items-start gap-2.5">
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-ameciclo" aria-hidden="true" />
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-medium leading-snug text-zinc-800">
                  {asset.title ?? 'Arquivo do acervo'}
                </span>
                {FILE_HINTS[asset.type] ? (
                  <span className="text-xs text-zinc-500">
                    {FILE_HINTS[asset.type]}
                  </span>
                ) : null}
              </div>
            </div>
            {asset.allowDownload && href ? (
              <DownloadButton entry={entry} asset={asset} />
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
