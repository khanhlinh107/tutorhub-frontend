import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { SuccessAlert } from '../components/Alert'
import { PageHeader } from '../components/PageHeader'
import { InvoiceList } from '../features/tuition/InvoiceList'

export function InvoicesPage() {
  const [params] = useSearchParams()
  const message = (useLocation().state as { message?: string } | null)?.message
  const month = params.get('month')
  return (
    <>
      <PageHeader title="Phiếu học phí">
        <Link className="btn" to={`/invoices/new${month && month !== 'owing' ? `?month=${month}` : ''}`}>
          Lập phiếu
        </Link>
      </PageHeader>
      {message && <SuccessAlert>{message}</SuccessAlert>}
      <InvoiceList />
    </>
  )
}
