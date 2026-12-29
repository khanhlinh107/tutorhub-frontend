import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ErrorAlert, SuccessAlert } from '../../components/Alert'
import { Field, SelectField } from '../../components/Field'
import { QueryState } from '../../components/QueryState'
import { readForm } from '../../lib/form'
import { useDebounced } from '../../lib/useDebounced'
import {
  guardianApi,
  guardianProfile,
  RELATIONSHIP_LABELS,
  studentApi,
  type LinkedGuardian,
  type Relationship,
} from './api'
import { GuardianSummary } from './GuardianSummary'
import { GuardianFields } from './profileFields'

export function GuardianSection({
  studentId,
  guardians,
  editable,
}: {
  studentId: string
  guardians: LinkedGuardian[]
  editable: boolean
}) {
  const refresh = useRefresh(studentId)
  const [adding, setAdding] = useState<'new' | 'existing' | null>(null)
  const unlink = useMutation({ mutationFn: studentApi.unlinkGuardian, onSuccess: refresh })
  const invite = useMutation({
    mutationFn: ({ id }: { id: string; email: string }) => guardianApi.invite(id),
    onSuccess: refresh,
  })

  return (
    <section className="card">
      <h2>Phụ huynh</h2>
      {guardians.length === 0 && <p className="muted">Chưa có phụ huynh nào được liên kết.</p>}
      <ul className="list">
        {guardians.map(({ relationship, guardian }) => (
          <li key={guardian.id}>
            <div>
              <GuardianSummary guardian={guardian} note={RELATIONSHIP_LABELS[relationship]} />
            </div>
            <div className="actions">
              {editable && guardian.account !== 'ACTIVE' && guardian.email && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={invite.isPending}
                  onClick={() => invite.mutate({ id: guardian.id, email: guardian.email! })}
                  aria-label={`${guardian.account === 'INVITED' ? 'Gửi lại lời mời cho' : 'Mời tài khoản cho'} ${guardian.fullName}`}
                >
                  {guardian.account === 'INVITED' ? 'Gửi lại lời mời' : 'Mời tài khoản'}
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary"
                disabled={unlink.isPending}
                onClick={() => {
                  if (window.confirm(`Gỡ liên kết với ${guardian.fullName}? Người này sẽ không xem được học sinh nữa.`)) {
                    unlink.mutate({ id: studentId, guardianId: guardian.id })
                  }
                }}
                aria-label={`Gỡ liên kết ${guardian.fullName}`}
              >
                Gỡ liên kết
              </button>
            </div>
          </li>
        ))}
      </ul>
      <ErrorAlert error={unlink.error ?? invite.error} />
      {invite.isSuccess && <SuccessAlert>Đã gửi lời mời tới {invite.variables.email}.</SuccessAlert>}

      {editable && adding === null && (
        <div className="actions">
          <button type="button" className="btn" onClick={() => setAdding('new')}>
            Thêm phụ huynh mới
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setAdding('existing')}>
            Chọn phụ huynh đã có
          </button>
        </div>
      )}
      {editable && adding === 'new' && <NewGuardian studentId={studentId} onClose={() => setAdding(null)} />}
      {editable && adding === 'existing' && (
        <ExistingGuardian
          studentId={studentId}
          linkedIds={guardians.map((item) => item.guardian.id)}
          onClose={() => setAdding(null)}
        />
      )}
    </section>
  )
}

function useRefresh(studentId: string) {
  const queryClient = useQueryClient()
  return async () => {
    await queryClient.invalidateQueries({ queryKey: ['student', studentId] })
    await queryClient.invalidateQueries({ queryKey: ['guardians'] })
  }
}

function useLink(studentId: string, onClose: () => void) {
  const refresh = useRefresh(studentId)
  return useMutation({
    mutationFn: studentApi.linkGuardian,
    onSuccess: async () => {
      await refresh()
      onClose()
    },
  })
}

function RelationshipSelect() {
  return (
    <SelectField label="Quan hệ" name="relationship" defaultValue="MOTHER">
      {Object.entries(RELATIONSHIP_LABELS).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </SelectField>
  )
}

function NewGuardian({ studentId, onClose }: { studentId: string; onClose: () => void }) {
  const link = useLink(studentId, onClose)
  return (
    <form
      className="inline-form"
      onSubmit={(event) => {
        const { relationship, ...profile } = readForm(event)
        link.mutate({
          id: studentId,
          relationship: relationship as Relationship,
          profile: guardianProfile(profile),
        })
      }}
    >
      <GuardianFields />
      <RelationshipSelect />
      <ErrorAlert error={link.error} />
      <button type="submit" className="btn" disabled={link.isPending}>
        {link.isPending ? 'Đang thêm…' : 'Thêm và liên kết'}
      </button>
      <button type="button" className="btn btn-secondary" onClick={onClose}>
        Bỏ qua
      </button>
    </form>
  )
}

function ExistingGuardian({
  studentId,
  linkedIds,
  onClose,
}: {
  studentId: string
  linkedIds: string[]
  onClose: () => void
}) {
  const link = useLink(studentId, onClose)
  const [text, setText] = useState('')
  const q = useDebounced(text.trim())
  const query = useQuery({
    queryKey: ['guardians', 'pick', q],
    queryFn: () => guardianApi.search({ q: q || undefined, status: 'ACTIVE', page: 0, size: 10 }),
    select: (page) => page.items.filter((guardian) => !linkedIds.includes(guardian.id)),
  })
  return (
    <form
      onSubmit={(event) => {
        const { relationship, guardianId } = readForm(event)
        link.mutate({ id: studentId, relationship: relationship as Relationship, guardianId })
      }}
    >
      <Field
        label="Tìm phụ huynh"
        type="search"
        value={text}
        placeholder="Tên, email hoặc số điện thoại"
        onChange={(event) => setText(event.target.value)}
      />
      <QueryState query={query} empty="Không tìm thấy phụ huynh nào khác.">
        {(items) => (
          <fieldset>
            <legend>Chọn phụ huynh</legend>
            {items.map((guardian) => (
              <label key={guardian.id} className="choice">
                <input type="radio" name="guardianId" value={guardian.id} required />
                <span>
                  <GuardianSummary
                    guardian={guardian}
                    note={guardian.students.map((student) => student.fullName).join(', ')}
                  />
                </span>
              </label>
            ))}
          </fieldset>
        )}
      </QueryState>
      <RelationshipSelect />
      <ErrorAlert error={link.error} />
      <div className="actions">
        <button type="submit" className="btn" disabled={link.isPending || !query.data?.length}>
          Liên kết
        </button>
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Bỏ qua
        </button>
      </div>
    </form>
  )
}
