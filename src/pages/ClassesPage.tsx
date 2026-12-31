import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorAlert, WarningAlert } from '../components/Alert'
import { SelectField } from '../components/Field'
import { QueryState } from '../components/QueryState'
import { useAuth } from '../features/auth/authContext'
import {
  CLASS_STATUS_LABELS,
  classApi,
  classDetails,
  type ClassDetails,
  type ClassStatus,
  type StudyClass,
} from '../features/classes/api'
import { ClassFields } from '../features/classes/ClassFields'
import { SizeBadge } from '../features/classes/SizeBadge'
import { currentFees, tuitionApi, type FeePolicy, type FeeType } from '../features/tuition/api'
import { FEE_TYPE_LABELS, feeText } from '../features/tuition/describe'
import { PriceField } from '../features/tuition/PriceField'
import { readForm, thisMonth } from '../lib/form'

export function ClassesPage() {
  const { me } = useAuth()
  const [closed, setClosed] = useState(false)
  const query = useQuery({
    queryKey: ['classes'],
    queryFn: classApi.list,
    select: (items) => items.filter((item) => (item.status === 'CLOSED') === closed),
  })
  const isOwner = me?.role === 'OWNER'
  const fees = useQuery({ ...currentFees, enabled: isOwner }).data
  const feeOf = (item: StudyClass) => {
    const fee = fees?.find(({ classId }) => classId === item.id)
    return fee ? feeText(fee) : 'Chưa có học phí'
  }
  return (
    <>
      <h1>Lớp học</h1>
      {isOwner && <CreateForm />}
      <section className="card">
        <h2>Danh sách lớp</h2>
        <div className="filters">
          <SelectField
            label="Hiển thị"
            value={closed ? 'closed' : 'open'}
            onChange={(event) => setClosed(event.target.value === 'closed')}
          >
            <option value="open">Lớp chưa đóng</option>
            <option value="closed">Lớp đã đóng</option>
          </SelectField>
        </div>
        <QueryState
          query={query}
          empty={
            closed ? 'Chưa có lớp nào đã đóng.' : isOwner ? 'Chưa có lớp nào.' : 'Bạn chưa được phân công lớp nào.'
          }
        >
          {(items) => (
            <ul className="list">
              {items.map((item) => (
                <li key={item.id}>
                  <div>
                    <Link to={`/classes/${item.id}`}>
                      <strong>{item.name}</strong>
                    </Link>
                    {item.status === 'DRAFT' && <span className="badge">{CLASS_STATUS_LABELS.DRAFT}</span>}
                    <small className="muted">
                      {item.subject}
                      {item.teachers.length > 0 && ` · ${item.teachers.map((teacher) => teacher.fullName).join(', ')}`}
                    </small>
                  </div>
                  <div className="actions">
                    {fees && <span className="muted">{feeOf(item)}</span>}
                    <SizeBadge item={item} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </section>
    </>
  )
}

interface NewClass {
  details: ClassDetails
  status: ClassStatus
  fee?: Omit<FeePolicy, 'from' | 'excusedAbsenceRule'>
}

function CreateForm() {
  const queryClient = useQueryClient()
  const [unitPrice, setUnitPrice] = useState<number | null>(null)
  const create = useMutation({
    mutationFn: async ({ fee, ...input }: NewClass) => {
      const { id, name } = await classApi.create(input)
      // The class exists by now. If only its price fails, that must not look like a failed class.
      const saved =
        !fee ||
        (await tuitionApi.setFee({ classId: id, from: thisMonth(), excusedAbsenceRule: 'DEDUCT', ...fee }).then(
          () => true,
          () => false,
        ))
      return { id, name, withoutFee: !saved }
    },
    onSuccess: () =>
      Promise.all(['classes', 'fees'].map((key) => queryClient.invalidateQueries({ queryKey: [key] }))),
  })
  return (
    <section className="card">
      <h2>Thêm lớp</h2>
      <form
        className="inline-form"
        onSubmit={(event) => {
          const form = event.currentTarget
          const { status, feeType, ...details } = readForm(event)
          create.mutate(
            {
              details: classDetails(details),
              status: status as ClassStatus,
              fee: unitPrice === null ? undefined : { feeType: feeType as FeeType, unitPrice },
            },
            {
              onSuccess: () => {
                form.reset()
                setUnitPrice(null)
              },
            },
          )
        }}
      >
        <ClassFields />
        <SelectField label="Cách tính học phí" name="feeType" defaultValue="MONTHLY">
          {Object.entries(FEE_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <PriceField
          label="Học phí (đồng)"
          placeholder="Không bắt buộc"
          value={unitPrice}
          onChange={setUnitPrice}
        />
        <SelectField label="Trạng thái" name="status" defaultValue="ACTIVE">
          <option value="ACTIVE">Mở lớp ngay</option>
          <option value="DRAFT">Lưu bản nháp</option>
        </SelectField>
        <button type="submit" className="btn" disabled={create.isPending}>
          {create.isPending ? 'Đang thêm…' : 'Thêm lớp'}
        </button>
      </form>
      <ErrorAlert error={create.error} />
      {create.data?.withoutFee && (
        <WarningAlert>
          Đã thêm lớp {create.data.name} nhưng chưa lưu được học phí.{' '}
          <Link to={`/classes/${create.data.id}/tuition`}>Đặt lại học phí</Link>
        </WarningAlert>
      )}
    </section>
  )
}
