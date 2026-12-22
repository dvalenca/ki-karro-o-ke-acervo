import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { CatalogEntry } from '#/lib/catalog'
import { PlayableAssets } from './PlayableAssets'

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

describe('PlayableAssets', () => {
  it('renderiza o embed do YouTube para karaoke_video autorizado', () => {
    render(
      <PlayableAssets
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
      <PlayableAssets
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

  it('mostra download apenas para asset com allowDownload=true', () => {
    render(
      <PlayableAssets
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

  it('não renderiza assets restritos ou não autorizados', () => {
    render(
      <PlayableAssets
        entry={entryWith([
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
            type: 'sung_audio',
            provider: 'github',
            title: 'Pendente',
            url: 'https://x/pendente.mp3',
            allowPlayback: true,
            allowDownload: false,
            rightsStatus: 'pending',
          },
        ])}
      />,
    )
    expect(screen.queryByText('Áudio restrito')).not.toBeInTheDocument()
    expect(screen.queryByText('Pendente')).not.toBeInTheDocument()
    expect(
      screen.getByText('Nenhuma mídia autorizada para reprodução pública ainda.'),
    ).toBeInTheDocument()
  })
})
