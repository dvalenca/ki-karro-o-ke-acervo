import Fuse from 'fuse.js'

import catalogJson from '#/data/catalog.json'

export type LyricsStatus = 'complete' | 'incomplete' | 'under_review'

export type AssetType =
  | 'karaoke_video'
  | 'sung_video'
  | 'sung_audio'
  | 'karaoke_audio'
  | 'instrumental'
  | 'original_audio'
  | 'reference_video'
  | 'reference_karaoke_video'
  | 'timed_lyrics'
  | 'kary_project'
  | 'cover'
  | 'other'

export type Provider = 'youtube' | 'github' | 'external'
export type RightsStatus = 'cleared' | 'pending' | 'unclear' | 'restricted'
export type CatalogSection =
  | 'synchronized'
  | 'unsynchronized'
  | 'duplicate'
  | 'incomplete'

export interface CatalogAsset {
  type: AssetType
  provider: Provider
  title?: string
  url?: string
  path?: string
  allowPlayback: boolean
  allowDownload: boolean
  rightsStatus: RightsStatus
  notes?: string
}

export interface CatalogEntry {
  catalogId: string
  title: string
  slug: string
  originalTitle: string
  originalArtist?: string
  originalComposers?: string
  authors?: string
  lyrics?: string
  description?: string
  themes?: string[]
  createdDate?: string
  lyricsStatus: LyricsStatus
  catalogSource?: {
    section: CatalogSection
    page?: number
  }
  assets: CatalogAsset[]
}

interface CatalogJson {
  version: number
  generatedAt: string
  entries: CatalogEntry[]
}

const catalog = catalogJson as CatalogJson

export function getCatalog(): CatalogEntry[] {
  return catalog.entries
}

export function getBySlug(slug: string): CatalogEntry | undefined {
  return catalog.entries.find((e) => e.slug === slug)
}

export function getAllThemes(): string[] {
  const themes = new Set<string>()
  for (const entry of catalog.entries) {
    for (const theme of entry.themes ?? []) themes.add(theme)
  }
  return [...themes].sort((a, b) => a.localeCompare(b, 'pt-BR'))
}

/** Normaliza texto para busca: minúsculas, sem acentos, espaços colapsados. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** Assets públicos: apenas autorizados para reprodução pública. */
export function playableAssets(entry: CatalogEntry): CatalogAsset[] {
  return entry.assets.filter(
    (a) => a.allowPlayback && a.rightsStatus === 'cleared',
  )
}

/** Assets com download autorizado. */
export function downloadableAssets(entry: CatalogEntry): CatalogAsset[] {
  return entry.assets.filter(
    (a) => a.allowDownload && a.allowPlayback && a.rightsStatus === 'cleared',
  )
}

const PARODY_VIDEO_TYPES: ReadonlySet<AssetType> = new Set([
  'karaoke_video',
  'sung_video',
])

const REFERENCE_TYPES: ReadonlySet<AssetType> = new Set([
  'reference_video',
  'reference_karaoke_video',
  'original_audio',
  'karaoke_audio',
  'instrumental',
  'other',
])

const ACERVO_FILE_TYPES: ReadonlySet<AssetType> = new Set([
  'timed_lyrics',
  'kary_project',
])

/** URL pública de um asset (externa ou cópia servida pelo site). */
export function assetUrl(
  entry: CatalogEntry,
  asset: CatalogAsset,
): string | undefined {
  if (asset.url) return asset.url
  if (asset.provider === 'github' && asset.path) {
    const clean = asset.path
      .replace(/\\/g, '/')
      .split('/')
      .map((part) => encodeURIComponent(part))
      .join('/')
    return `/parodies/${encodeURIComponent(entry.slug)}/${clean}`
  }
  return undefined
}

/** Vídeos da própria paródia (canal da Ameciclo). */
export function parodyVideoAssets(entry: CatalogEntry): CatalogAsset[] {
  return playableAssets(entry).filter((a) => PARODY_VIDEO_TYPES.has(a.type))
}

/** Gravações cantadas da paródia. */
export function parodyAudioAssets(entry: CatalogEntry): CatalogAsset[] {
  return playableAssets(entry).filter((a) => a.type === 'sung_audio')
}

/** Links e áudios da música de referência / karaokê da referência. */
export function referenceAssets(entry: CatalogEntry): CatalogAsset[] {
  return playableAssets(entry).filter((a) => REFERENCE_TYPES.has(a.type))
}

/** Arquivos do acervo para download (letra sincronizada, projeto do Kary). */
export function acervoFileAssets(entry: CatalogEntry): CatalogAsset[] {
  return playableAssets(entry).filter((a) => ACERVO_FILE_TYPES.has(a.type))
}

export function getCoverAsset(entry: CatalogEntry): CatalogAsset | undefined {
  return playableAssets(entry).find((a) => a.type === 'cover')
}

export function hasParodyVideo(entry: CatalogEntry): boolean {
  return parodyVideoAssets(entry).length > 0
}

export function hasParodyRecording(entry: CatalogEntry): boolean {
  return parodyAudioAssets(entry).length > 0
}

/** Divide o parâmetro `theme` (temas separados por vírgula) em lista única. */
export function splitThemes(value?: string): string[] {
  if (!value) return []
  const themes = new Set<string>()
  for (const part of value.split(',')) {
    const theme = part.trim()
    if (theme) themes.add(theme)
  }
  return [...themes]
}

/** Filtro multi-tema: a paródia entra se tiver qualquer um dos temas. */
export function matchesThemes(
  entry: CatalogEntry,
  themes: readonly string[],
): boolean {
  if (themes.length === 0) return true
  return (entry.themes ?? []).some((theme) => themes.includes(theme))
}

/** Versões alternativas: mesma música original, ficha diferente. */
export function relatedEntries(
  entry: CatalogEntry,
  all: CatalogEntry[] = catalog.entries,
): CatalogEntry[] {
  const original = normalize(entry.originalTitle)
  return all.filter(
    (e) =>
      e.catalogId !== entry.catalogId && normalize(e.originalTitle) === original,
  )
}

export function youtubeId(url: string): string | undefined {
  const match =
    url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/) ?? []
  return match[1]
}

export interface SearchMatch {
  entry: CatalogEntry
  /** Segmentos da letra ao redor do trecho encontrado (para destaque). */
  lyricsSegments: Array<{ text: string; match: boolean }>
  /** Índices de match por campo (para destaque em títulos etc.). */
  fieldMatches: Map<string, ReadonlyArray<readonly [number, number]>>
}

const fuse = new Fuse(catalog.entries, {
  keys: [
    { name: 'title', weight: 0.5 },
    { name: 'originalTitle', weight: 0.35 },
    { name: 'originalArtist', weight: 0.2 },
    { name: 'authors', weight: 0.2 },
    { name: 'lyrics', weight: 0.4 },
    { name: 'themes', weight: 0.2 },
    { name: 'description', weight: 0.1 },
  ],
  threshold: 0.4,
  ignoreLocation: true,
  ignoreDiacritics: true,
  includeMatches: true,
  minMatchCharLength: 2,
})

const SNIPPET_RADIUS = 60

export function searchCatalog(query: string): SearchMatch[] {
  const q = query.trim()
  if (!q) return []
  const results = fuse.search(q)
  return results.map((r) => {
    const fieldMatches = new Map<string, ReadonlyArray<readonly [number, number]>>()
    let lyricsSegments: Array<{ text: string; match: boolean }> = []

    for (const match of r.matches ?? []) {
      if (!match.key || !Array.isArray(match.indices)) continue
      fieldMatches.set(match.key, match.indices)
      if (match.key === 'lyrics') {
        lyricsSegments = snippetSegments(
          match.value ?? '',
          match.indices as ReadonlyArray<readonly [number, number]>,
        )
      }
    }
    return { entry: r.item, lyricsSegments, fieldMatches }
  })
}

/** Recorta a letra ao redor do primeiro match, marcando os trechos. */
export function snippetSegments(
  value: string,
  indices: ReadonlyArray<readonly [number, number]>,
): Array<{ text: string; match: boolean }> {
  if (indices.length === 0) return [{ text: value, match: false }]
  const first = indices[0][0]
  const last = indices[indices.length - 1][1]
  const start = Math.max(0, first - SNIPPET_RADIUS)
  const end = Math.min(value.length, last + SNIPPET_RADIUS)
  const segments: Array<{ text: string; match: boolean }> = []
  if (start > 0) segments.push({ text: '…', match: false })
  let cursor = start
  for (const [s, e] of indices) {
    const ms = Math.max(s, start)
    const me = Math.min(e + 1, end)
    if (me <= ms) continue
    if (ms > cursor) segments.push({ text: value.slice(cursor, ms), match: false })
    segments.push({ text: value.slice(ms, me), match: true })
    cursor = me
  }
  if (cursor < end) segments.push({ text: value.slice(cursor, end), match: false })
  if (end < value.length) segments.push({ text: '…', match: false })
  return segments
}
