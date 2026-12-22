import { Download, FileText, Headphones, Video } from 'lucide-react'

import type { CatalogAsset, CatalogEntry } from '#/lib/catalog'
import { downloadableAssets, playableAssets } from '#/lib/catalog'
import { YouTubeEmbed } from '#/components/YouTubeEmbed'

const TYPE_ICONS = {
  karaoke_video: Video,
  sung_video: Video,
  sung_audio: Headphones,
  karaoke_audio: Headphones,
  instrumental: Headphones,
  timed_lyrics: FileText,
  kary_project: FileText,
  cover: FileText,
} as const

function AssetLabel({ asset }: { asset: CatalogAsset }) {
  const icon =
    asset.type in TYPE_ICONS
      ? TYPE_ICONS[asset.type as keyof typeof TYPE_ICONS]
      : FileText
  const Icon = icon
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-800">
      <Icon className="h-4 w-4" aria-hidden="true" />
      {asset.title ?? asset.type}
    </span>
  )
}

/**
 * Renderiza apenas mídias autorizadas publicamente (playableAssets).
 * O botão de download só aparece para downloadableAssets.
 */
export function PlayableAssets({ entry }: { entry: CatalogEntry }) {
  const playable = playableAssets(entry)
  const downloadable = downloadableAssets(entry)

  if (playable.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        Nenhuma mídia autorizada para reprodução pública ainda.
      </p>
    )
  }

  return (
    <ul className="flex flex-col gap-4">
      {playable.map((asset, i) => {
        const isVideo = asset.type === 'karaoke_video' || asset.type === 'sung_video'
        const isAudio = asset.type.endsWith('_audio')
        const isDownloadable = downloadable.some((d) => d === asset)
        return (
          <li key={`${asset.type}-${asset.url ?? asset.path ?? i}`} className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <AssetLabel asset={asset} />
              {isDownloadable && asset.url ? (
                <a
                  href={asset.url}
                  download
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md bg-ameciclo px-2.5 py-1 text-xs font-medium text-white hover:bg-ameciclo-dark"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Baixar
                </a>
              ) : null}
            </div>
            {isVideo && asset.url ? (
              <YouTubeEmbed url={asset.url} title={asset.title ?? entry.title} />
            ) : null}
            {isAudio && asset.url ? (
              <audio controls preload="none" className="w-full">
                <source src={asset.url} />
                Seu navegador não suporta áudio.{' '}
                <a href={asset.url} rel="noopener noreferrer" className="text-ameciclo underline">
                  Abrir o arquivo ↗
                </a>
              </audio>
            ) : null}
            {!isVideo && !isAudio && asset.url ? (
              <a
                href={asset.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-ameciclo underline"
              >
                Abrir arquivo ↗
              </a>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
