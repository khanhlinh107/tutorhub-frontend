import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { Field, SelectField } from '../../components/Field'
import { Pager } from '../../components/Pager'
import { Loaded } from '../../components/QueryState'
import { Stats, type Stat } from '../../components/Stats'
import { Tabs } from '../../components/Tabs'
import { formatMonth, isMonth, monthNumber, monthsBack } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { useDebounced } from '../../lib/useDebounced'
import { classApi } from '../classes/api'
import { lastMonth, tuitionApi, type InvoiceList as Invoices, type InvoiceState } from './api'
import { INVOICE_STATES } from './describe'
import { InvoiceTable } from './InvoiceTable'

const MONTHS_SHOWN = 12
/** Value of the month filter for everything that is still owed, from any month. */
const OWING = 'owing'

/** Invoices of a month or everything still owed, of one class or of all. The filter is in the address, so "back" keeps it. */
export function InvoiceList({ classId }: { classId?: string }) {
  const [params, setParams] = useSearchParams()
  const chosen = params.get('month')
  const month = chosen === OWING ? undefined : isMonth(chosen) ? chosen : lastMonth()
  const asked = params.get('state')
  const state = asked !== null && asked in INVOICE_STATES ? (asked as InvoiceState) : null
  const page = Number(params.get('page')) || 0
  const filter = {
    month,
    classId: classId ?? params.get('class') ?? undefined,
    state: state ?? undefined,
    q: useDebounced(params.get('q')?.trim() || undefined),
    page,
  }
  const query = useQuery({
    queryKey: ['invoices', filter],
    queryFn: () => tuitionApi.list(filter),
    placeholderData: keepPreviousData,
  })

  const withParams = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries({ page: '', ...changes })) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    return next
  }
  const set = (changes: Record<string, string>) =>
    setParams(withParams(changes), { replace: true, preventScrollReset: true })

  return (
    <>
      <form role="search" className="inline-form filters" onSubmit={(event) => event.preventDefault()}>
        <Field
          label="Tìm phiếu"
          type="search"
          maxLength={120}
          placeholder="Mã phiếu hoặc tên học sinh"
          value={params.get('q') ?? ''}
          onChange={(event) => set({ q: event.target.value })}
        />
        <SelectField
          label="Kỳ học phí"
          value={month ?? OWING}
          onChange={(event) => set({ month: event.target.value, state: '' })}
        >
          {monthsBack(lastMonth(), MONTHS_SHOWN).map((value) => (
            <option key={value} value={value}>
              {formatMonth(value)}
            </option>
          ))}
          <option value={OWING}>Còn nợ của mọi tháng</option>
        </SelectField>
        {!classId && <ClassFilter value={params.get('class') ?? ''} onChange={(value) => set({ class: value })} />}
      </form>
      <Loaded query={query}>
        {(data) => (
          <>
            <Summary data={data} month={month} toOwing={`?${withParams({ month: OWING, state: '' })}`} />
            <Tabs label="Trạng thái phiếu">
              {[null, ...shownStates(data, month)].map((value) => (
                <Link
                  key={value ?? ''}
                  to={`?${withParams({ state: value ?? '' })}`}
                  replace
                  preventScrollReset
                  className={value === state ? 'active' : undefined}
                  aria-current={value === state ? 'true' : undefined}
                >
                  {value ? INVOICE_STATES[value].label : 'Tất cả'} (
                  {value ? data.counts[value] : Object.values(data.counts).reduce((sum, count) => sum + count, 0)})
                </Link>
              ))}
            </Tabs>
            {data.items.length === 0 ? (
              <p className="card muted">{emptyText(data, month, filter.q)}</p>
            ) : (
              <InvoiceTable items={data.items} hide={{ class: classId !== undefined, month: month !== undefined }} />
            )}
            <Pager
              page={data.page}
              size={data.size}
              total={data.total}
              onChange={(next) => set({ page: next ? String(next) : '' })}
            />
          </>
        )}
      </Loaded>
    </>
  )
}

/** Drafts are rare, so their tab only shows when there are some. Paid invoices cannot be in the list of debts. */
function shownStates({ counts }: Invoices, month: string | undefined): InvoiceState[] {
  if (!month) return ['UNPAID', 'PARTIAL']
  return [...(['UNPAID', 'PARTIAL', 'PAID', 'CANCELLED'] as const), ...(counts.DRAFT > 0 ? (['DRAFT'] as const) : [])]
}

function emptyText(data: Invoices, month: string | undefined, q: string | undefined): string {
  if (q || data.summary.issued > 0) return 'Không có phiếu nào phù hợp.'
  return month ? `Tháng ${monthNumber(month)} chưa có phiếu nào.` : 'Không còn phiếu nào chưa đóng đủ.'
}

function ClassFilter({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const classes = useQuery({ queryKey: ['classes'], queryFn: classApi.list })
  return (
    <SelectField label="Lớp" value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">Tất cả lớp</option>
      {classes.data?.map((item) => (
        <option key={item.id} value={item.id}>
          {item.name}
        </option>
      ))}
    </SelectField>
  )
}

function Summary({
  data: { summary },
  month,
  toOwing,
}: {
  data: Invoices
  month: string | undefined
  toOwing: string
}) {
  const owed: Stat = {
    label: 'Còn nợ',
    value: formatMoney(summary.remainingAmount),
    note: `${summary.owing} phiếu chưa đủ tiền`,
    tone: summary.remainingAmount > 0 ? 'error' : undefined,
  }
  if (!month) return <Stats items={[owed]} />
  return (
    <Stats
      items={[
        { label: 'Đã phát hành', value: formatMoney(summary.issuedAmount), note: `${summary.issued} phiếu` },
        {
          label: 'Đã thu',
          value: formatMoney(summary.paidAmount),
          note:
            summary.issuedAmount > 0 &&
            `${Math.floor((100 * summary.paidAmount) / summary.issuedAmount)}% số tiền phải thu`,
          tone: 'ok',
        },
        owed,
        {
          label: 'Quá hạn từ kỳ trước',
          value: formatMoney(summary.earlierOverdueAmount),
          note: summary.earlierOverdue > 0 && (
            <Link to={toOwing} replace>
              {summary.earlierOverdue} phiếu của tháng trước đó
            </Link>
          ),
          tone: summary.earlierOverdue > 0 ? 'error' : undefined,
        },
      ]}
    />
  )
}
