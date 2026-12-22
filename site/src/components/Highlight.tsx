/** Destaca trechos de texto (busca) com <mark>. */
export function Highlight({
  text,
  indices,
}: {
  text: string
  indices?: ReadonlyArray<readonly [number, number]>
}) {
  if (!indices || indices.length === 0) return <>{text}</>
  const parts: React.ReactNode[] = []
  let cursor = 0
  for (const [s, e] of indices) {
    if (s > cursor) parts.push(text.slice(cursor, s))
    parts.push(<mark key={s}>{text.slice(s, e + 1)}</mark>)
    cursor = e + 1
  }
  if (cursor < text.length) parts.push(text.slice(cursor))
  return <>{parts}</>
}
