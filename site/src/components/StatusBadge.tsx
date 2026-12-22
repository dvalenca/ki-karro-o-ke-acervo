import type { LyricsStatus } from '#/lib/catalog'

const STYLES: Record<LyricsStatus, string> = {
  complete: 'bg-ameciclo-light text-ameciclo-dark border-teal-200',
  incomplete: 'bg-amber-50 text-amber-800 border-amber-200',
  under_review: 'bg-sky-50 text-sky-800 border-sky-200',
}

const LABELS: Record<LyricsStatus, string> = {
  complete: 'Letra completa',
  incomplete: 'Letra incompleta',
  under_review: 'Em revisão',
}

export function StatusBadge({ status }: { status: LyricsStatus }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${STYLES[status]}`}
    >
      {LABELS[status]}
    </span>
  )
}
