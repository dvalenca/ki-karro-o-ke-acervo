#!/usr/bin/env node
/**
 * Agrega parodies/<slug>/metadata.json em catalog.json (raiz) e em
 * site/src/data/catalog.json (consumido pelo app), validando cada ficha.
 *
 * Uso: node scripts/build-catalog.mjs
 */

import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const PARODIES_DIR = join(ROOT, 'parodies')
const OUT_ROOT = join(ROOT, 'catalog.json')
const OUT_SITE = join(ROOT, 'site', 'src', 'data', 'catalog.json')
const PUBLIC_ASSETS_DIR = join(ROOT, 'site', 'public', 'parodies')

const ASSET_TYPES = new Set([
  'karaoke_video',
  'sung_video',
  'sung_audio',
  'karaoke_audio',
  'instrumental',
  'original_audio',
  'reference_video',
  'reference_karaoke_video',
  'timed_lyrics',
  'kary_project',
  'cover',
  'other',
])
const PROVIDERS = new Set(['youtube', 'github', 'external'])
const RIGHTS = new Set(['cleared', 'pending', 'unclear', 'restricted'])
const LYRICS_STATUS = new Set(['complete', 'incomplete', 'under_review'])
const SECTIONS = new Set(['synchronized', 'unsynchronized', 'duplicate', 'incomplete'])
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/

const errors = []

function fail(msg) {
  errors.push(msg)
}

function validateEntry(entry, file, dirName) {
  const where = `(${file})`
  for (const key of ['catalogId', 'title', 'slug', 'originalTitle', 'lyricsStatus', 'assets']) {
    if (entry[key] === undefined || entry[key] === null) {
      fail(`${where}: campo obrigatório ausente: ${key}`)
    }
  }
  for (const key of [
    'catalogId',
    'title',
    'slug',
    'originalTitle',
    'originalArtist',
    'originalComposers',
    'authors',
    'lyrics',
    'description',
    'createdDate',
  ]) {
    if (entry[key] !== undefined && typeof entry[key] !== 'string') {
      fail(`${where}: campo ${key} deve ser string`)
    }
  }
  if (entry.slug && !SLUG_RE.test(entry.slug)) {
    fail(`${where}: slug inválido: "${entry.slug}" (esperado [a-z0-9-])`)
  }
  if (entry.slug && entry.slug !== dirName) {
    fail(`${where}: slug "${entry.slug}" difere do diretório "parodies/${dirName}/"`)
  }
  if (!Array.isArray(entry.assets)) {
    fail(`${where}: assets deve ser lista`)
  }
  if (entry.lyricsStatus && !LYRICS_STATUS.has(entry.lyricsStatus)) {
    fail(`${where}: lyricsStatus inválido: ${entry.lyricsStatus}`)
  }
  if (entry.themes !== undefined) {
    if (
      !Array.isArray(entry.themes) ||
      entry.themes.some((theme) => typeof theme !== 'string' || !theme.trim())
    ) {
      fail(`${where}: themes deve ser lista de strings não vazias`)
    }
  }
  if (entry.catalogSource && !SECTIONS.has(entry.catalogSource.section)) {
    fail(`${where}: catalogSource.section inválido: ${entry.catalogSource.section}`)
  }
  for (const asset of entry.assets ?? []) {
    const aw = `${where} asset ${asset.type ?? '?'}`
    if (!ASSET_TYPES.has(asset.type)) fail(`${aw}: type inválido: ${asset.type}`)
    if (!PROVIDERS.has(asset.provider)) fail(`${aw}: provider inválido: ${asset.provider}`)
    if (!RIGHTS.has(asset.rightsStatus)) fail(`${aw}: rightsStatus inválido: ${asset.rightsStatus}`)
    if (typeof asset.allowPlayback !== 'boolean' || typeof asset.allowDownload !== 'boolean') {
      fail(`${aw}: allowPlayback/allowDownload devem ser booleanos`)
    }
    if (asset.allowDownload && !asset.allowPlayback) {
      fail(`${aw}: allowDownload=true exige allowPlayback=true`)
    }
    if (asset.allowDownload && asset.rightsStatus !== 'cleared') {
      fail(`${aw}: download exige rightsStatus=cleared`)
    }
    if (asset.provider === 'youtube' && !asset.url) {
      fail(`${aw}: asset youtube precisa de url`)
    }
    if (asset.provider === 'github' && !asset.url && !asset.path) {
      fail(`${aw}: asset github precisa de url ou path`)
    }
    if (asset.provider === 'github' && asset.path) {
      const cleanPath = asset.path.replace(/\\/g, '/')
      if (cleanPath.startsWith('/') || cleanPath.split('/').includes('..')) {
        fail(`${aw}: path github inválido: ${asset.path}`)
      } else if (asset.rightsStatus === 'cleared') {
        const source = join(PARODIES_DIR, dirName, cleanPath)
        if (!existsSync(source)) {
          fail(`${aw}: arquivo público ausente: parodies/${dirName}/${cleanPath}`)
        }
      }
    }
    if (asset.rightsStatus === 'restricted' && (asset.allowPlayback || asset.allowDownload)) {
      fail(`${aw}: asset restricted não pode ser tocável/baixável`)
    }
  }
}

/**
 * Copia os arquivos públicos (`cleared` + provider github) de cada ficha para
 * `site/public/parodies/<slug>/...`, servidos pelo app em `/parodies/<slug>/...`.
 */
function copyPublicAssets(slug, entry) {
  for (const asset of entry.assets) {
    if (asset.provider !== 'github' || !asset.path) continue
    if (asset.rightsStatus !== 'cleared') continue
    const relative = asset.path.replace(/\\/g, '/')
    const source = join(PARODIES_DIR, slug, relative)
    const target = join(PUBLIC_ASSETS_DIR, slug, relative)
    if (!existsSync(source)) continue
    mkdirSync(dirname(target), { recursive: true })
    copyFileSync(source, target)
  }
}

function main() {
  const slugs = readdirSync(PARODIES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)

  const publicEntries = []
  const seenIds = new Map()
  const seenSlugs = new Map()

  for (const slug of slugs) {
    const file = join(PARODIES_DIR, slug, 'metadata.json')
    let entry
    try {
      entry = JSON.parse(readFileSync(file, 'utf8'))
    } catch (err) {
      fail(`não foi possível ler ${file}: ${err.message}`)
      continue
    }
    validateEntry(entry, `parodies/${slug}/metadata.json`, slug)
    if (entry.catalogId) {
      if (seenIds.has(entry.catalogId)) {
        fail(`catalogId duplicado: "${entry.catalogId}" em ${seenIds.get(entry.catalogId)} e parodies/${slug}/`)
      }
      seenIds.set(entry.catalogId, slug)
    }
    if (entry.slug) {
      if (seenSlugs.has(entry.slug)) {
        fail(`slug duplicado: "${entry.slug}"`)
      }
      seenSlugs.set(entry.slug, slug)
    }
    // O catálogo agregado é público: apenas mídias com direitos liberados
    // (`cleared`) são exportadas; pendentes/incertas/restritas permanecem só
    // na ficha-fonte (`parodies/<slug>/metadata.json`) para curadoria.
    const publicEntry = {
      ...entry,
      assets: Array.isArray(entry.assets)
        ? entry.assets.filter((asset) => asset.rightsStatus === 'cleared')
        : [],
    }
    publicEntries.push({ slug, publicEntry })
  }

  if (errors.length > 0) {
    console.error('Falha na validação do catálogo:')
    for (const err of errors) console.error(' -', err)
    process.exit(1)
  }

  // Recria a cópia pública dos assets a cada build, sem resíduos de fichas
  // removidas ou assets que deixaram de ser públicos.
  rmSync(PUBLIC_ASSETS_DIR, { recursive: true, force: true })
  for (const { slug, publicEntry } of publicEntries) {
    copyPublicAssets(slug, publicEntry)
  }

  const entries = publicEntries.map(({ publicEntry }) => publicEntry)
  entries.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'))

  // Mantém o timestamp quando as fichas não mudaram: evita diff ruidoso e
  // garante que `node scripts/build-catalog.mjs` seja idempotente no CI.
  let existing = null
  try {
    existing = JSON.parse(readFileSync(OUT_ROOT, 'utf8'))
  } catch {
    existing = null
  }
  const unchanged =
    existing &&
    existing.version === 1 &&
    typeof existing.generatedAt === 'string' &&
    JSON.stringify(existing.entries) === JSON.stringify(entries)
  const catalog = {
    version: 1,
    generatedAt: unchanged ? existing.generatedAt : new Date().toISOString(),
    entries,
  }
  const payload = JSON.stringify(catalog, null, 2) + '\n'

  writeFileSync(OUT_ROOT, payload)
  mkdirSync(join(ROOT, 'site', 'src', 'data'), { recursive: true })
  writeFileSync(OUT_SITE, payload)

  console.log(
    `OK: ${entries.length} fichas → catalog.json e site/src/data/catalog.json`,
  )
}

main()
