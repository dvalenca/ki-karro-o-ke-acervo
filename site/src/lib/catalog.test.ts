import { describe, expect, it } from 'vitest'

import type { CatalogEntry } from './catalog'
import {
  acervoFileAssets,
  assetUrl,
  downloadableAssets,
  getBySlug,
  getCatalog,
  getCoverAsset,
  hasParodyRecording,
  matchesThemes,
  normalize,
  parodyAudioAssets,
  parodyVideoAssets,
  playableAssets,
  referenceAssets,
  relatedEntries,
  searchCatalog,
  snippetSegments,
  splitThemes,
  youtubeId,
} from './catalog'

function fakeEntry(overrides: Partial<CatalogEntry> = {}): CatalogEntry {
  return {
    catalogId: 'fake',
    title: 'Fake',
    slug: 'fake',
    originalTitle: 'Original Fake',
    lyrics: 'letra de teste',
    lyricsStatus: 'complete',
    assets: [],
    ...overrides,
  }
}

describe('normalize', () => {
  it('remove acentos e normaliza caixa/espaços', () => {
    expect(normalize('Ciclovia')).toBe('ciclovia')
    expect(normalize('Não Leve a Mal')).toBe('nao leve a mal')
    expect(normalize('  Muitos    espaços  ')).toBe('muitos espacos')
  })
})

describe('busca', () => {
  it('encontra por trecho da letra (com acentos diferentes)', () => {
    const results = searchCatalog('vai lá pra ciclovia')
    const slugs = results.map((r) => r.entry.slug)
    expect(slugs).toContain('anna-julia')
  })

  it('encontra por título com acento omitido', () => {
    const results = searchCatalog('nao leve a mal')
    expect(results.map((r) => r.entry.slug)).toContain('nao-leve-a-mal')
  })

  it('gera trecho da letra com o termo marcado', () => {
    const results = searchCatalog('ciclovia')
    const anna = results.find((r) => r.entry.slug === 'anna-julia')
    expect(anna).toBeDefined()
    const marked = anna!.lyricsSegments.filter((s) => s.match).map((s) => s.text)
    expect(marked.some((t) => t.toLowerCase().includes('ciclovia'))).toBe(true)
  })
})

describe('versões alternativas', () => {
  it('relaciona fichas com a mesma música original', () => {
    const magrela = getBySlug('magrela')
    if (!magrela) throw new Error('ficha magrela ausente no catálogo')
    const related = relatedEntries(magrela)
    expect(related.map((r) => r.slug)).toContain('magrela-versao-2')
  })

  it('relaciona os dois lados de Apesar de Você', () => {
    const ladoA = getBySlug('apesar-de-voce-lado-a')
    if (!ladoA) throw new Error('ficha apesar-de-voce-lado-a ausente')
    expect(relatedEntries(ladoA).map((r) => r.slug)).toContain(
      'apesar-de-voce-lado-b',
    )
  })
})

describe('permissões de mídia', () => {
  it('só expõe assets com rightsStatus cleared e allowPlayback', () => {
    const entry = fakeEntry({
      assets: [
        { type: 'sung_audio', provider: 'github', url: 'https://x/ok.mp3', allowPlayback: true, allowDownload: false, rightsStatus: 'cleared' },
        { type: 'instrumental', provider: 'github', url: 'https://x/pending.mp3', allowPlayback: true, allowDownload: false, rightsStatus: 'pending' },
        { type: 'sung_audio', provider: 'github', url: 'https://x/no-play.mp3', allowPlayback: false, allowDownload: false, rightsStatus: 'cleared' },
        { type: 'original_audio', provider: 'github', url: 'https://x/restrito.mp3', allowPlayback: true, allowDownload: false, rightsStatus: 'restricted' },
      ],
    })
    const playable = playableAssets(entry)
    expect(playable).toHaveLength(1)
    expect(playable[0].url).toBe('https://x/ok.mp3')
  })

  it('download exige allowDownload + cleared + allowPlayback', () => {
    const entry = fakeEntry({
      assets: [
        { type: 'sung_audio', provider: 'github', url: 'https://x/a.mp3', allowPlayback: true, allowDownload: true, rightsStatus: 'cleared' },
        { type: 'sung_audio', provider: 'github', url: 'https://x/b.mp3', allowPlayback: true, allowDownload: true, rightsStatus: 'pending' },
        { type: 'sung_audio', provider: 'github', url: 'https://x/c.mp3', allowPlayback: true, allowDownload: false, rightsStatus: 'cleared' },
      ],
    })
    const downloads = downloadableAssets(entry)
    expect(downloads).toHaveLength(1)
    expect(downloads[0].url).toBe('https://x/a.mp3')
  })

  it('asset restricted nunca aparece em playable ou downloadable', () => {
    const entry = fakeEntry({
      assets: [
        { type: 'karaoke_video', provider: 'youtube', url: 'https://www.youtube.com/watch?v=abc12345678', allowPlayback: true, allowDownload: false, rightsStatus: 'restricted' },
      ],
    })
    expect(playableAssets(entry)).toHaveLength(0)
    expect(downloadableAssets(entry)).toHaveLength(0)
  })
})

describe('catálogo importado do DOCX', () => {
  it('mantém 100 fichas com slugs/ids únicos e letras preenchidas', () => {
    const entries = getCatalog()
    expect(entries).toHaveLength(100)
    expect(new Set(entries.map((e) => e.slug)).size).toBe(100)
    expect(new Set(entries.map((e) => e.catalogId)).size).toBe(100)
    expect(entries.every((e) => (e.lyrics ?? '').trim().length > 0)).toBe(true)
  })

  it('inclui as três paródias novas que vieram dos assets/playlist', () => {
    for (const slug of ['pedalar', 'dopamina', 'cai-na-vala']) {
      const entry = getBySlug(slug)
      expect(entry, slug).toBeDefined()
      expect((entry?.lyrics ?? '').trim().length).toBeGreaterThan(0)
    }
    expect(getBySlug('pedalar')?.originalTitle).toBe('ESTRELAR')
    expect(getBySlug('dopamina')?.originalTitle).toBe('EU AMO VOCÊ')
    expect(getBySlug('cai-na-vala')?.originalTitle).toBe('DORMI NA PRAÇA')
  })

  it('separa as letras sem vazar títulos de seção ou o manual do DOCX', () => {
    const entries = getCatalog()
    const vazamentos = entries.filter((e) =>
      /MÚSICAS (SINCRONIZADAS|NÃO|INCOMPLETAS|DUPLICATAS)|Manual de colocação|TÍTULO 1 -/.test(
        e.lyrics ?? '',
      ),
    )
    expect(vazamentos).toEqual([])
  })

  it('preserva o início das letras com vozes de apoio entre parênteses', () => {
    const whatsUp = getBySlug('what-s-up')
    expect(whatsUp?.lyrics).toContain('(E eu também)')
    const morena = getBySlug('morena-tropicana')
    expect(morena?.lyrics).toContain('(Ai ai que dor)')
    const dizem = getBySlug('dizem-que-sou-louca')
    expect(dizem?.lyrics).not.toContain('sem versão karaokê')
  })

  it('não deixa o rodapé institucional do DOCX vazar para as letras', () => {
    const entries = getCatalog()
    const vazamentos = entries.filter((e) =>
      /Mais sucessos em:|ki-karro-o-ke\.ameciclo\.org/i.test(e.lyrics ?? ''),
    )
    expect(vazamentos).toEqual([])
  })

  it('publica no agregado somente assets com direitos liberados (cleared)', () => {
    const entries = getCatalog()
    const naoLiberados = entries.flatMap((e) =>
      e.assets.filter((a) => a.rightsStatus !== 'cleared'),
    )
    expect(naoLiberados).toEqual([])
  })

  it('mantém os títulos/autores corrigidos das fichas importadas', () => {
    expect(getBySlug('moda-so-de-burgues')?.title).toBe('Moda Só de Burguês')
    expect(getBySlug('moda-so-de-burgues')?.authors).toBe('Ju Dolores')
    expect(getBySlug('a-rua-e-reta')?.title).toBe('A Rua É Reta')
    expect(getBySlug('a-rua-e-reta')?.authors).toBe('Camilalalá')
    expect(getBySlug('e-me-de-motivos')?.title).toBe('É')
  })
})

describe('mídias, referências e temas', () => {
  it('separa o vídeo da paródia dos links da música de referência', () => {
    const magrela = getBySlug('magrela')
    if (!magrela) throw new Error('ficha magrela ausente')
    expect(parodyVideoAssets(magrela).length).toBeGreaterThan(0)
    expect(referenceAssets(magrela).map((a) => a.type)).toContain(
      'reference_karaoke_video',
    )
    expect(referenceAssets(magrela).some((a) => a.type === 'karaoke_video')).toBe(
      false,
    )
    const atropelado = getBySlug('atropelado')
    if (!atropelado) throw new Error('ficha atropelado ausente')
    expect(referenceAssets(atropelado).map((a) => a.type)).toContain('reference_video')
  })

  it('diferencia o karaokê da referência do vídeo da paródia', () => {
    const magrela = getBySlug('magrela')
    if (!magrela) throw new Error('ficha magrela ausente')
    expect(referenceAssets(magrela).some((a) => a.type === 'reference_karaoke_video')).toBe(
      true,
    )
    expect(parodyVideoAssets(magrela).some((a) => a.url?.includes('o0MVQEoFUrw'))).toBe(
      true,
    )
  })

  it('não exibe links históricos indisponíveis', () => {
    const moda = getBySlug('moda-so-de-burgues')
    if (!moda) throw new Error('ficha moda-so-de-burgues ausente')
    expect(referenceAssets(moda)).toEqual([])
  })

  it('publica capa WebP, letra LRC e projeto do Kary com URLs locais', () => {
    const atropelado = getBySlug('atropelado')
    if (!atropelado) throw new Error('ficha atropelado ausente')
    const cover = getCoverAsset(atropelado)
    expect(cover).toBeDefined()
    expect(assetUrl(atropelado, cover!)).toBe('/parodies/atropelado/assets/cover.webp')
    expect(acervoFileAssets(atropelado).map((a) => a.type)).toEqual(
      expect.arrayContaining(['timed_lyrics', 'kary_project']),
    )
  })

  it('reproduz gravações cantadas públicas e não expõe áudios pendentes', () => {
    const pedalar = getBySlug('pedalar')
    const atropelado = getBySlug('atropelado')
    if (!pedalar || !atropelado) throw new Error('fichas ausentes')
    expect(parodyAudioAssets(pedalar).map((a) => a.path)).toContain(
      'assets/gravacao-cantada.mp3',
    )
    expect(hasParodyRecording(pedalar)).toBe(true)
    const semGravacao = getBySlug('a-ciclofaixa')
    if (!semGravacao) throw new Error('ficha a-ciclofaixa ausente')
    expect(hasParodyRecording(semGravacao)).toBe(false)
    // O instrumental de referência existe na ficha-fonte como pending, mas
    // não é exportado para o catálogo público consumido pelo site.
    expect(
      atropelado.assets.some((a) => a.type === 'instrumental'),
    ).toBe(false)
  })

  it('normaliza temas multi-seleção e combina por OU', () => {
    expect(splitThemes('cidade, chuva,cidade,')).toEqual(['cidade', 'chuva'])
    const entry = fakeEntry({ themes: ['cidade', 'chuva'] })
    expect(matchesThemes(entry, [])).toBe(true)
    expect(matchesThemes(entry, ['chuva', 'motorista'])).toBe(true)
    expect(matchesThemes(entry, ['motorista'])).toBe(false)
  })
})

describe('utilitários', () => {
  it('extrai o id do YouTube de urls watch e youtu.be', () => {
    expect(youtubeId('https://www.youtube.com/watch?v=E4ziz_Xpjjo')).toBe(
      'E4ziz_Xpjjo',
    )
    expect(youtubeId('https://youtu.be/E4ziz_Xpjjo?t=30')).toBe('E4ziz_Xpjjo')
    expect(youtubeId('https://example.com')).toBeUndefined()
  })

  it('snippet marca os trechos encontrados', () => {
    const segs = snippetSegments('abc ciclo rua def', [[4, 8]])
    expect(segs.some((s) => s.match && s.text === 'ciclo')).toBe(true)
  })
})
