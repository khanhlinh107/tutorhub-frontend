import { useQuery } from '@tanstack/react-query'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Loaded } from '../components/QueryState'
import { lastMonth, tuitionApi, type StudentPreview } from '../features/tuition/api'
import { discountText, feeText, lessonNotes } from '../features/tuition/describe'
import { isMonth, monthNumber } from '../lib/dates'
import { formatMoney, formatSigned } from '../lib/money'

/** What every student of a class would pay, and why, before anything is issued. */
export function InvoicePreviewPage() {
  const { classId = '' } = useParams()
  const [params] = useSearchParams()
  const asked = params.get('month')
  const month = isMonth(asked) ? asked : lastMonth()
  const query = useQuery({
    queryKey: ['invoices', 'preview', month, classId],
    queryFn: () => tuitionApi.previewClass(classId, month),
    staleTime: 0,
  })
  const batch = `/invoices/new?month=${month}`
  return (
    <>
      <p>
        <Link to={batch}>← Lập phiếu học phí</Link>
      </p>
      <Loaded query={query}>
        {({ summary, students }) => (
          <>
            <PageHeader
              title={`Xem trước phiếu ${summary.className}`}
              note={[
                `Kỳ ${monthNumber(month)}`,
                summary.fee && feeText(summary.fee),
                `${summary.lessons} buổi trong kỳ`,
              ]
                .filter(Boolean)
                .join(' · ')}
            >
              {summary.state === 'READY' && (
                <Link className="btn" to={`${batch}&class=${classId}`}>
                  Phát hành lớp này
                </Link>
              )}
            </PageHeader>
            {students.length === 0 ? (
              <p className="card muted">Không có phiếu nào cần lập cho lớp này.</p>
            ) : (
              <PreviewTable students={students} lessonCount={summary.lessons} />
            )}
          </>
        )}
      </Loaded>
    </>
  )
}

function PreviewTable({ students, lessonCount }: { students: StudentPreview[]; lessonCount: number }) {
  return (
    <div className="card row-table preview-table">
      <table>
        <thead>
          <tr>
            <th scope="col">Học sinh</th>
            <th scope="col">Ghi chú điểm danh</th>
            <th scope="col" className="number">
              Buổi tính tiền
            </th>
            <th scope="col" className="number">
              Học phí
            </th>
            <th scope="col" className="number">
              Giảm giá
            </th>
            <th scope="col" className="number">
              Kỳ trước
            </th>
            <th scope="col" className="number">
              Phải đóng
            </th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <PreviewRow key={student.enrollmentId} student={student} lessonCount={lessonCount} />
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={6}>
              Tổng {students.length} phiếu
            </th>
            <td className="number">
              <strong>{formatMoney(students.reduce((total, student) => total + student.total, 0))}</strong>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

function PreviewRow({ student, lessonCount }: { student: StudentPreview; lessonCount: number }) {
  const { adjustments, discount, discountAmount } = student
  return (
    <tr>
      <th scope="row">
        {student.studentName}
        <small className="muted">{student.studentCode}</small>
      </th>
      <td>
        {lessonNotes(student.lessons, lessonCount).map((note) => (
          <span key={note} className="note-line">
            {note}
          </span>
        ))}
      </td>
      <td className="number" data-label="Buổi tính tiền">
        {student.chargedCount}/{lessonCount}
      </td>
      <td className="number" data-label="Học phí">
        {formatMoney(student.tuition)}
      </td>
      <td className="number" data-label="Giảm giá">
        {discountAmount > 0 ? `−${formatMoney(discountAmount)}` : '—'}
        {discount.type === 'PERCENT' && <small className="muted">{discountText(discount)}</small>}
      </td>
      <td className="number" data-label="Kỳ trước">
        {adjustments.length === 0
          ? '—'
          : adjustments.map(({ invoiceId, amount, month }) => (
              <span key={invoiceId} className="note-line">
                {formatSigned(amount)}
                <small className="muted">tháng {monthNumber(month)}</small>
              </span>
            ))}
      </td>
      <td className="number" data-label="Phải đóng">
        <strong>{formatMoney(student.total)}</strong>
      </td>
    </tr>
  )
}
