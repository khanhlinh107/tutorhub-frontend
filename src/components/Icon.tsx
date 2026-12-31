/** Symbols in public/icons.svg. */
export type IconName =
  | 'dashboard'
  | 'bell'
  | 'school'
  | 'calendar'
  | 'check'
  | 'homework'
  | 'folder'
  | 'file'
  | 'grades'
  | 'students'
  | 'guardians'
  | 'inbox'
  | 'teachers'
  | 'room'
  | 'receipt'
  | 'wallet'
  | 'reminder'
  | 'reports'
  | 'history'
  | 'settings'
  | 'organizations'
  | 'more'
  | 'right'
  | 'left'
  | 'tick'

/** Decorative: the text next to it carries the meaning. */
export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`/icons.svg#${name}`} />
    </svg>
  )
}
