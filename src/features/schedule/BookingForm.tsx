import { useQuery } from '@tanstack/react-query'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Field, SelectField } from '../../components/Field'
import { Loaded } from '../../components/QueryState'
import { readForm } from '../../lib/form'
import { scheduleApi, type Booking, type RoomRef, type ScheduleOptions, type TeacherRef } from './api'
import { ConflictAlert } from './ConflictAlert'

interface Props {
  classId: string
  initial?: { startTime: string; endTime: string; teacher: TeacherRef; room: RoomRef | null }
  /** The day fields, which differ between one lesson and a weekly schedule. */
  children: ReactNode
  submitLabel: string
  pending: boolean
  error: unknown
  onSubmit: (values: Record<string, string>, booking: Booking, event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
}

/** Time, teacher and room of anything that goes on the calendar. */
export function BookingForm(props: Props) {
  const options = useQuery({
    queryKey: ['class', props.classId, 'schedule-options'],
    queryFn: () => scheduleApi.options(props.classId),
  })
  return <Loaded query={options}>{(found) => <LoadedForm {...props} options={found} />}</Loaded>
}

function LoadedForm({
  options: { teachers, rooms },
  initial,
  children,
  submitLabel,
  pending,
  error,
  onSubmit,
  onClose,
}: Props & { options: ScheduleOptions }) {
  // A teacher who left the class, or an archived room, is not offered any more.
  const [teacherId, setTeacherId] = useState((teachers.find(({ id }) => id === initial?.teacher.id) ?? teachers[0])?.id)
  const [roomId, setRoomId] = useState(rooms.find(({ id }) => id === initial?.room?.id)?.id ?? '')
  return (
    <form
      onSubmit={(event) => {
        const values = readForm(event)
        const { startTime, endTime } = values
        onSubmit(values, { startTime, endTime, teacherId, roomId: roomId || undefined }, event)
      }}
    >
      {children}
      <div className="field-row">
        <Field label="Bắt đầu" name="startTime" type="time" required defaultValue={initial?.startTime} />
        <Field label="Kết thúc" name="endTime" type="time" required defaultValue={initial?.endTime} />
      </div>
      {(teachers.length > 1 || rooms.length > 0) && (
        <div className="field-row">
          {teachers.length > 1 && (
            <SelectField label="Giáo viên" value={teacherId} onChange={(event) => setTeacherId(event.target.value)}>
              {teachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.fullName}
                </option>
              ))}
            </SelectField>
          )}
          {rooms.length > 0 && (
            <SelectField label="Phòng" value={roomId} onChange={(event) => setRoomId(event.target.value)}>
              <option value="">Chưa xếp phòng</option>
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name} ({room.capacity} chỗ)
                </option>
              ))}
            </SelectField>
          )}
        </div>
      )}
      <ConflictAlert
        error={error}
        onUse={(suggestion) => {
          if (suggestion.teacherId) setTeacherId(suggestion.teacherId)
          if (suggestion.roomId) setRoomId(suggestion.roomId)
        }}
      />
      <div className="actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Bỏ qua
        </button>
        <button type="submit" className="btn" disabled={pending}>
          {pending ? 'Đang lưu…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
