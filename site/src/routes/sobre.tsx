import { createFileRoute } from '@tanstack/react-router'
import { Bike } from 'lucide-react'

export const Route = createFileRoute('/sobre')({
  head: () => ({
    meta: [{ title: 'Sobre · Ki-Karro-Okê' }],
  }),
  component: SobrePage,
})

function SobrePage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <header className="flex items-center gap-3">
        <Bike className="h-8 w-8 text-ameciclo" aria-hidden="true" />
        <h1 className="text-3xl font-bold text-ameciclo-dark">Sobre o Ki-Karro-Okê</h1>
      </header>

      <div className="flex flex-col gap-4 text-zinc-700">
        <p>
          Para contemplar a diretriz de Cultura da Bicicleta, a Ameciclo mantém
          um programa de paródias temáticas do pedalar nas cidades. Elas falam
          das vantagens de usar a bicicleta, dos aperreios de pedalar na rua,
          dos sonhos, das conquistas e das frustrações de quem pedala.
        </p>
        <p>
          O Ki-Karro-Okê alegra as festas de cicloativistas: uma catarse
          coletiva enquanto nos divertimos cantando. Use as paródias à
          vontade, divirta-se — afinal, quem canta os carros espanta!
        </p>
        <p>
          Este site é o catálogo público do acervo: letras, vídeos e gravações
          das paródias, links da música de referência e arquivos autorizados.
          Cada ficha separa o vídeo/gravação da própria paródia dos links da
          música original e do karaokê/playback da referência. O acervo
          permanente fica versionado no{' '}
          <a
            href="https://github.com/dvalenca/ki-karro-o-ke-acervo"
            target="_blank"
            rel="noopener noreferrer"
            className="text-ameciclo underline"
          >
            GitHub
          </a>
          , os vídeos são distribuídos pelo canal da Ameciclo no YouTube e o
          editor usado para sincronizar as letras é o{' '}
          <a
            href="https://github.com/Ameciclo/kary-ki-karro-o-ke"
            target="_blank"
            rel="noopener noreferrer"
            className="text-ameciclo underline"
          >
            Kary Karaokê
          </a>
          .
        </p>
      </div>

      <section className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <h2 className="mb-1 font-semibold">Aviso de direitos</h2>
        <p>
          As paródias são criações coletivas inspiradas em músicas de terceiros.
          Este catálogo publica apenas o que está autorizado para uso público,
          e os arquivos para download são liberados caso a caso. Se você é
          detentor de direitos de algum conteúdo exibido aqui e deseja sua
          remoção, fale com a Ameciclo.
        </p>
      </section>

      <section className="text-sm text-zinc-600">
        <h2 className="mb-1 font-semibold text-zinc-800">Créditos</h2>
        <p>
          Paródias de autoria de integrantes e colaboradores da Ameciclo ao
          longo dos anos (os créditos estão em cada ficha). Catálogo histórico
          compilado em 2019, recuperado e enriquecido em 2026 com as capas,
          letras sincronizadas, projetos do Kary e gravações recebidas do
          acervo. Site construído com TanStack Start, com o catálogo servido a
          partir do repositório do acervo.
        </p>
      </section>
    </div>
  )
}
