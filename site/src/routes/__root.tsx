import { HeadContent, Scripts, createRootRoute, Link, useRouterState } from '@tanstack/react-router'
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
      { name: 'theme-color', content: '#008080' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      {
        rel: 'preconnect',
        href: 'https://fonts.gstatic.com',
        crossOrigin: 'anonymous',
      },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Open+Sans:ital,wght@0,300..800;1,300..800&display=swap',
      },
    ],
  }),
  shellComponent: RootDocument,
})

const NAV_ITEMS = [
  { to: '/', label: 'Catálogo' },
  { to: '/contribua', label: 'Contribua' },
  { to: '/sobre', label: 'Sobre' },
] as const

function RootDocument({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  function isActive(to: string) {
    if (to === '/') return pathname === '/'
    return pathname.startsWith(to)
  }

  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body className="flex min-h-screen flex-col bg-zinc-50 font-sans text-zinc-900 antialiased">
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-ameciclo-dark focus:shadow-md"
        >
          Pular para o conteúdo
        </a>
        <header className="sticky top-0 z-40 bg-ameciclo text-white shadow-sm">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3 sm:px-6">
            <Link
              to="/"
              className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-white"
              aria-label="Ki-Karro-Okê — página inicial"
            >
              <Bike className="h-6 w-6" aria-hidden="true" />
              Ki-Karro-Okê
            </Link>
            <nav aria-label="Principal" className="flex items-center gap-5 text-sm font-semibold uppercase tracking-wide sm:ml-auto">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isActive(item.to) ? 'page' : undefined}
                  className={`border-b-2 pb-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                    isActive(item.to)
                      ? 'border-white text-white'
                      : 'border-transparent text-teal-50 hover:border-white/60 hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 outline-none sm:px-6">{children}</main>
        <footer className="mt-10 bg-gray-200 text-sm text-gray-600">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
            <div>
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-black">Ameciclo</h2>
              <p className="leading-relaxed">
                Associação Metropolitana de Ciclistas do Recife. Cultura da
                bicicleta, mobilidade ativa e cidades mais humanas.
              </p>
              <p className="mt-2">contato@ameciclo.org</p>
            </div>
            <div>
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-black">Navegue</h2>
              <ul className="space-y-1.5">
                <li>
                  <Link to="/" className="hover:text-ameciclo hover:underline">
                    Catálogo de paródias
                  </Link>
                </li>
                <li>
                  <Link to="/contribua" className="hover:text-ameciclo hover:underline">
                    Contribua
                  </Link>
                </li>
                <li>
                  <Link to="/sobre" className="hover:text-ameciclo hover:underline">
                    Sobre o projeto
                  </Link>
                </li>
                <li>
                  <a
                    href="https://ameciclo.org"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-ameciclo hover:underline"
                  >
                    Site da Ameciclo ↗
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-black">Redes</h2>
              <ul className="space-y-1.5">
                <li>
                  <a
                    href="https://instagram.com/ameciclo"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-ameciclo hover:underline"
                  >
                    Instagram ↗
                  </a>
                </li>
                <li>
                  <a
                    href="https://t.me/ameciclo"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-ameciclo hover:underline"
                    title="Página da Ameciclo no Telegram"
                  >
                    Telegram (página) ↗
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.youtube.com/ameciclo"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-ameciclo hover:underline"
                  >
                    YouTube ↗
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/dvalenca/ki-karro-o-ke-acervo"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-ameciclo hover:underline"
                  >
                    GitHub do acervo ↗
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-300 px-4 py-4 text-center text-xs text-gray-600">
            Ki-Karro-Okê · paródias de bicicleta da Ameciclo · Quem canta os carros espanta!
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
