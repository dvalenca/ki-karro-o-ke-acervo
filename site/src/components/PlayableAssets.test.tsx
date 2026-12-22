import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { CatalogEntry } from '#/lib/catalog'
import { AcervoFiles, ParodyMedia, ReferenceMedia } from './PlayableAssets'

function entryWith(assets: CatalogEntry['assets']): CatalogEntry {
  return {
    catalogId: 'teste',
    title: 'Paródia Teste',
    slug: 'teste',
    originalTitle: 'Original',
    lyricsStatus: 'complete',
    assets,
  }
}

describe('ParodyMedia', () => {
  it('renderiza o embed do YouTube para karaoke_video autorizado', () => {
    render(
      <ParodyMedia
        entry={entryWith([
          {
            type: 'karaoke_video',
            provider: 'youtube',
            title: 'Vídeo karaokê',
            url: 'https://www.youtube.com/watch?v=E4ziz_Xpjjo',
            allowPlayback: true,
            allowDownload: false,
            rightsStatus: 'cleared',
          },
        ])}
      />,
    )
    const iframe = screen.getByTitle('Vídeo karaokê')
    expect(iframe).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/E4ziz_Xpjjo',
    )
  })

  it('não mostra botão de download quando allowDownload=false', () => {
    render(
      <ParodyMedia
        entry={entryWith([
          {
            type: 'sung_audio',
            provider: 'github',
            title: 'Versão cantada',
            url: 'https://x/sung.mp3',
            allowPlayback: true,
            allowDownload: false,
            rightsStatus: 'cleared',
          },
        ])}
      />,
    )
    expect(screen.queryByText('Baixar')).not.toBeInTheDocument()
    expect(screen.getByText('Versão cantada')).toBeInTheDocument()
  })

  it('exibe mensagem quando não há mídia da paródia', () => {
    render(
      <ParodyMedia
        entry={entryWith([
          {
            type: 'reference_video',
            provider: 'youtube',
            title: 'Referência',
            url: 'https://www.youtube.com/watch?v=t11SQ_oOL9g',
            allowPlayback: true,
            allowDownload: false,
            rightsStatus: 'cleared',
          },
        ])}
      />,
    )
    expect(
      screen.getByText('Ainda não há vídeo ou gravação desta paródia no acervo.'),
    ).toBeInTheDocument()
  })
})

describe('ReferenceMedia', () => {
  it('diferencia referência e karaokê da referência e ignora restritos', () => {
    render(
      <ReferenceMedia
        entry={entryWith([
          {
            type: 'reference_video',
            provider: 'youtube',
            title: 'Música de referência (YouTube)',
            url: 'https://www.youtube.com/watch?v=t11SQ_oOL9g',
            allowPlayback: true,
            allowDownload: false,
            rightsStatus: 'cleared',
          },
          {
            type: 'reference_karaoke_video',
            provider: 'youtube',
            title: 'Karaokê da referência (YouTube)',
            url: 'https://www.youtube.com/watch?v=E4ziz_Xpjjo',
            allowPlayback: true,
            allowDownload: false,
            rightsStatus: 'cleared',
          },
          {
            type: 'original_audio',
            provider: 'github',
            title: 'Áudio restrito',
            url: 'https://x/restrito.mp3',
            allowPlayback: true,
            allowDownload: false,
            rightsStatus: 'restricted',
          },
          {
            type: 'karaoke_video',
            provider: 'youtube',
            title: 'Vídeo da paródia não deve entrar aqui',
            url: 'https://www.youtube.com/watch?v=jR61WE_KhZc',
            allowPlayback: true,
            allowDownload: false,
            rightsStatus: 'cleared',
          },
        ])}
      />,
    )
    expect(screen.getByText('Música de referência (YouTube)')).toBeInTheDocument()
    expect(screen.getByText('Karaokê da referência (YouTube)')).toBeInTheDocument()
    expect(screen.getByText('Vídeo da música original')).toBeInTheDocument()
    expect(screen.getByText('Versão karaokê/playback da música original')).toBeInTheDocument()
    expect(screen.queryByText('Áudio restrito')).not.toBeInTheDocument()
    expect(
      screen.queryByText('Vídeo da paródia não deve entrar aqui'),
    ).not.toBeInTheDocument()
  })

  it('mostra download apenas para áudio de referência com allowDownload=true', () => {
    render(
      <ReferenceMedia
        entry={entryWith([
          {
            type: 'instrumental',
            provider: 'github',
            title: 'Instrumental',
            url: 'https://x/instrumental.mp3',
            allowPlayback: true,
            allowDownload: true,
            rightsStatus: 'cleared',
          },
        ])}
      />,
    )
    const link = screen.getByText('Baixar')
    expect(link).toHaveAttribute('href', 'https://x/instrumental.mp3')
  })
})

describe('AcervoFiles', () => {
  it('oferece download de LRC e projeto do Kary', () => {
    render(
      <AcervoFiles
        entry={entryWith([
          {
            type: 'timed_lyrics',
            provider: 'github',
            title: 'Letra sincronizada (LRC)',
            path: 'assets/letra.lrc',
            allowPlayback: true,
            allowDownload: true,
            rightsStatus: 'cleared',
          },
          {
            type: 'kary_project',
            provider: 'github',
            title: 'Projeto do Kary',
            path: 'assets/projeto.kary',
            allowPlayback: true,
            allowDownload: true,
            rightsStatus: 'cleared',
          },
        ])}
      />,
    )
    const links = screen.getAllByText('Baixar')
    expect(links).toHaveLength(2)
    expect(links[0]).toHaveAttribute('href', '/parodies/teste/assets/letra.lrc')
    expect(links[1]).toHaveAttribute('href', '/parodies/teste/assets/projeto.kary')
  })
})
