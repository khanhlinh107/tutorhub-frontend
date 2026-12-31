/** Initials of the last two words, the part of a Vietnamese name people use. */
export function Avatar({ name }: { name: string }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
  return (
    <span className="avatar" aria-hidden="true">
      {initials}
    </span>
  )
}
