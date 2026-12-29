export function Pager({
  page,
  size,
  total,
  onChange,
}: {
  page: number
  size: number
  total: number
  onChange: (page: number) => void
}) {
  const pages = Math.max(1, Math.ceil(total / size))
  if (pages === 1 && page === 0) return null
  return (
    <div className="actions">
      <button type="button" className="btn btn-secondary" disabled={page === 0} onClick={() => onChange(page - 1)}>
        Trang trước
      </button>
      <span>
        Trang {page + 1}/{pages}
      </span>
      <button type="button" className="btn btn-secondary" disabled={page + 1 >= pages} onClick={() => onChange(page + 1)}>
        Trang sau
      </button>
    </div>
  )
}
