import { useQuery } from '@tanstack/react-query'
import { QueryState } from '../../components/QueryState'
import { formatMoney } from '../../lib/money'
import { tuitionApi } from './api'
import { InvoiceTable } from './InvoiceTable'

/** All invoices of a student in every class, newest first. */
export function StudentInvoices({ studentId }: { studentId: string }) {
  const query = useQuery({
    queryKey: ['student', studentId, 'invoices'],
    queryFn: () => tuitionApi.ofStudent(studentId),
  })
  return (
    <section className="card">
      <h2>Học phí</h2>
      <QueryState query={query} empty="Chưa có phiếu học phí nào.">
        {(items) => {
          const owed = items.reduce((sum, { remaining }) => sum + remaining, 0)
          return (
            <>
              <p className={owed > 0 ? 'is-owed' : 'muted'}>
                {owed > 0 ? `Còn nợ ${formatMoney(owed)}.` : 'Đã đóng đủ mọi phiếu.'}
              </p>
              <InvoiceTable items={items} hide={{ student: true }} />
            </>
          )
        }}
      </QueryState>
    </section>
  )
}
