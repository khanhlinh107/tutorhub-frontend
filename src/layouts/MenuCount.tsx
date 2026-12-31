/** How many things wait for a decision behind a menu item. The spaces keep the words apart for screen readers. */
export function MenuCount({ count }: { count: number | undefined }) {
  if (!count) return null
  return (
    <>
      {' '}
      <span className="badge badge-warn">
        {count} <span className="visually-hidden">việc chờ xử lý</span>
      </span>
    </>
  )
}
