import { HeadContent, Scripts, createRootRoute, Link } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { Bike } from 'lucide-react'

import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      {
        title: 'Ki-Karro-Okê — o karaokê de paródias da Ameciclo',
      },
      {
        name: 'description',
        content:
          'Catálogo de paródias de bicicleta da Ameciclo: leia as letras, cante com os vídeos de karaokê e baixe os arquivos autorizados.',
      },
      { property: 'og:title', content: 'Ki-Karro-Okê' },
      {
        property: 'og:description',
        content: 'O karaokê de paródias da Ameciclo',
      },
      { property: 'og:type', content: 'website' },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body className="flex min-h-screen flex-col bg-zinc-50 text-zinc-900 antialiased">
        <header className="border-b border-zinc-200 bg-white">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-4">
            <Link to="/" className="flex items-center gap-2 text-lg font-bold text-green-800">
              <Bike className="h-6 w-6" aria-hidden="true" />
              Ki-Karro-Okê
            </Link>
            <nav aria-label="Principal" className="flex items-center gap-4 text-sm">
              <Link to="/" className="text-zinc-700 hover:text-green-700 hover:underline">
                Catálogo
              </Link>
              <Link to="/contribua" className="text-zinc-700 hover:text-green-700 hover:underline">
                Contribua
              </Link>
              <Link to="/sobre" className="text-zinc-700 hover:text-green-700 hover:underline">
                Sobre
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t border-zinc-200 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-4 text-sm text-zinc-500">
            <p>
              Ki-Karro-Okê · paródias de bicicleta da{' '}
              <a
                href="https://ameciclo.org"
                target="_blank"
                rel="noopener noreferrer"
                className="text-green-700 underline"
              >
                Ameciclo
              </a>
              . Quem canta os carros espanta!
            </p>
          </div>
        </footer>
        {import.meta.env.DEV ? (
          <TanStackDevtools
            config={{ position: 'bottom-right' }}
            plugins={[{ name: 'Tanstack Router', render: <TanStackRouterDevtoolsPanel /> }]}
          />
        ) : null}
        <Scripts />
      </body>
    </html>
  )
}
