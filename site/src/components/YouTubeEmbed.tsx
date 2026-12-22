import { youtubeId } from '#/lib/catalog'

/** Embed do YouTube sem cookies, com carregamento preguiçoso. */
export function YouTubeEmbed({
  url,
  title,
}: {
  url: string
  title: string
}) {
  const id = youtubeId(url)
  if (!id) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="text-green-700 underline">
        Assistir no YouTube ↗
      </a>
    )
  }
  return (
    <div className="aspect-video w-full overflow-hidden rounded-lg border border-zinc-200">
      <iframe
        className="h-full w-full"
        src={`https://www.youtube-nocookie.com/embed/${id}`}
        title={title}
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </div>
  )
}
