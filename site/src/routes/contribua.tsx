import { createFileRoute, Link } from '@tanstack/react-router'
import { Code2, Laptop, Mail, MessageCircle, Send } from 'lucide-react'

export const Route = createFileRoute('/contribua')({
  head: () => ({
    meta: [{ title: 'Contribua · Ki-Karro-Okê' }],
  }),
  component: ContribuaPage,
})

const REPO_ACERVO = 'https://github.com/dvalenca/ki-karro-o-ke-acervo'
const REPO_KARY = 'https://github.com/Ameciclo/kary-ki-karro-o-ke'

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
    descricao: 'Mande sua contribuição pelo Telegram de contato da Ameciclo.',
    url: 'https://t.me/ameciclo_info',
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
  {
    nome: 'GitHub',
    descricao: 'Abra uma issue ou envie um pull request com fichas, letras e correções.',
    url: REPO_ACERVO,
    Icone: Code2,
    cor: 'bg-slate-800 hover:bg-slate-900',
  },
  {
    nome: 'Kary Karaokê',
    descricao: 'Contribua com o editor modificado que sincroniza letras e gera os projetos de karaokê.',
    url: REPO_KARY,
    Icone: Laptop,
    cor: 'bg-ameciclo-dark hover:bg-ameciclo',
  },
]

function ContribuaPage() {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold text-ameciclo-dark">Contribua com uma paródia</h1>
        <p className="mt-2 text-zinc-600">
          Tem uma letra de paródia, um vídeo, uma gravação ou só uma ideia
          engraçada sobre pedalar na cidade? A Ameciclo adoraria receber!
          As contribuições são revisadas e entram no catálogo com os devidos
          créditos.
        </p>
      </header>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-600">
          <h2 className="mb-1 font-semibold text-zinc-800">Contribuindo pelo GitHub</h2>
          <ul className="list-inside list-disc space-y-1">
            <li>
              Abra uma{' '}
              <a
                href={`${REPO_ACERVO}/issues`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ameciclo underline"
              >
                issue
              </a>{' '}
              para relatar uma letra errada, link quebrado ou sugerir uma paródia.
            </li>
            <li>
              Envie um{' '}
              <a
                href={REPO_ACERVO}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ameciclo underline"
              >
                pull request
              </a>{' '}
              criando ou editando <code className="rounded bg-zinc-100 px-1">parodies/&lt;slug&gt;/metadata.json</code>.
            </li>
            <li>
              Depois rode <code className="rounded bg-zinc-100 px-1">node scripts/build-catalog.mjs</code> para
              validar a ficha e atualizar o catálogo.
            </li>
            <li>
              Arquivos autorizados (capa, letra sincronizada, gravação) podem ir
              junto na pasta <code className="rounded bg-zinc-100 px-1">parodies/&lt;slug&gt;/assets/</code>;
              mídias com direitos em revisão ficam como <code className="rounded bg-zinc-100 px-1">pending</code> e não
              aparecem no site.
            </li>
          </ul>
          <p className="mt-3">
            O fluxo completo está documentado no{' '}
            <a
              href={`${REPO_ACERVO}/blob/main/README.md`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-ameciclo underline"
            >
              README do acervo
            </a>{' '}
            e na página{' '}
            <Link to="/sobre" className="text-ameciclo underline">
              Sobre
            </Link>
            .
          </p>
        </section>

        <section className="rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-600">
          <h2 className="mb-1 font-semibold text-zinc-800">
            Contribuindo com o Kary Karaokê modificado
          </h2>
          <p>
            O{' '}
            <a
              href={REPO_KARY}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-ameciclo underline"
            >
              Kary Karaokê
            </a>{' '}
            é o editor usado pela Ameciclo para sincronizar as letras e gerar os
            projetos de karaokê. Ele é um fork do Kary com melhorias para o
            fluxo do Ki-Karro-Okê.
          </p>
          <ul className="mt-2 list-inside list-disc space-y-1">
            <li>
              Importe o catálogo do acervo em <strong>Importar acervo</strong>{' '}
              (<code className="rounded bg-zinc-100 px-1">catalog.json</code> ou um ZIP do repositório)
              para criar projetos a partir das fichas.
            </li>
            <li>
              Nas fichas com projeto pronto, baixe <strong>Projeto do Kary</strong>{' '}
              (<code className="rounded bg-zinc-100 px-1">.kary</code>) ou a{' '}
              <strong>letra sincronizada</strong>{' '}
              (<code className="rounded bg-zinc-100 px-1">.lrc</code>) e continue a edição;
              projetos antigos <code className="rounded bg-zinc-100 px-1">.kleproj</code> também podem ser abertos
              em <strong>Importar projeto</strong>.
            </li>
            <li>
              Melhorias no editor (correções, novos recursos ou o próprio fluxo
              de acervo) são bem-vindas como issue ou pull request no{' '}
              <a
                href={REPO_KARY}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ameciclo underline"
              >
                repositório do Kary Karaokê
              </a>
              .
            </li>
          </ul>
        </section>
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-600">
        <h2 className="mb-1 font-semibold text-zinc-800">O que incluir na contribuição</h2>
        <ul className="list-inside list-disc space-y-1">
          <li>O nome da música original (se você souber);</li>
          <li>A letra da paródia, completa ou um trecho;</li>
          <li>Autoria (seu nome ou o coletivo);</li>
          <li>
            Links separados: o vídeo/gravação da paródia, a música de referência
            e, quando houver, a versão karaokê da referência;
          </li>
          <li>Arquivos de capa, letra sincronizada ou projeto do Kary, se tiver.</li>
        </ul>
        <p className="mt-3">
          As contribuições passam por uma curadoria antes de serem publicadas.
          Nada é publicado sem autorização.
        </p>
      </section>
    </div>
  )
}
