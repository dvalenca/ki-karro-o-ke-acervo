import { createFileRoute } from '@tanstack/react-router'
import { Mail, MessageCircle, Send } from 'lucide-react'

export const Route = createFileRoute('/contribua')({
  head: () => ({
    meta: [{ title: 'Contribua · Ki-Karro-Okê' }],
  }),
  component: ContribuaPage,
})

/** Mensagem pré-preenchida para os canais de contato. */
const MENSAGEM = encodeURIComponent(
  'Olá! Quero contribuir com uma paródia do Ki-Karro-Okê da Ameciclo.',
)

const CANAIS = [
  {
    nome: 'WhatsApp',
    descricao: 'Envie a letra, o vídeo ou a ideia de paródia direto no WhatsApp.',
    url: `https://wa.me/5581997860060?text=${MENSAGEM}`,
    Icone: MessageCircle,
    cor: 'bg-ameciclo hover:bg-ameciclo-dark',
  },
  {
    nome: 'Telegram',
    descricao: 'Mande sua contribuição pelo Telegram da Ameciclo.',
    url: 'https://t.me/ameciclo',
    Icone: Send,
    cor: 'bg-sky-700 hover:bg-sky-800',
  },
  {
    nome: 'E-mail',
    descricao: 'Prefere escrever com calma? Mande um e-mail para o contato da Ameciclo.',
    url: 'mailto:contato@ameciclo.org?subject=Contribui%C3%A7%C3%A3o%20Ki-Karro-Ok%C3%AA&body=Ol%C3%A1!%20Quero%20contribuir%20com%20uma%20par%C3%B3dia%20do%20Ki-Karro-Ok%C3%AA.',
    Icone: Mail,
    cor: 'bg-zinc-800 hover:bg-zinc-900',
  },
]

function ContribuaPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold text-ameciclo-dark">Contribua com uma paródia</h1>
        <p className="mt-2 text-zinc-600">
          Tem uma letra de paródia, um vídeo, uma gravação ou só uma ideia
          engraçada sobre pedalar na cidade? A Ameciclo adoraria receber!
          As contribuições são revisadas e entram no catálogo com os devidos
          créditos.
        </p>
      </header>

      <ul className="grid gap-4 sm:grid-cols-3">
        {CANAIS.map(({ nome, descricao, url, Icone, cor }) => (
          <li key={nome}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex h-full flex-col gap-2 rounded-lg p-4 text-white shadow-sm transition ${cor}`}
            >
              <Icone className="h-6 w-6" aria-hidden="true" />
              <span className="font-semibold">{nome}</span>
              <span className="text-sm opacity-90">{descricao}</span>
            </a>
          </li>
        ))}
      </ul>

      <section className="rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-600">
        <h2 className="mb-1 font-semibold text-zinc-800">O que incluir na contribuição</h2>
        <ul className="list-inside list-disc space-y-1">
          <li>O nome da música original (se você souber);</li>
          <li>A letra da paródia, completa ou um trecho;</li>
          <li>Autoria (seu nome ou o coletivo);</li>
          <li>Links ou arquivos de vídeo/áudio, se tiver.</li>
        </ul>
        <p className="mt-3">
          As contribuições passam por uma curadoria antes de serem publicadas.
          Nada é publicado sem autorização.
        </p>
      </section>
    </div>
  )
}
