import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ErrorAlert } from '../components/Alert'
import { Field } from '../components/Field'
import { QueryState } from '../components/QueryState'
import { roomApi, type Room } from '../features/rooms/api'
import { readForm } from '../lib/form'

export function RoomsPage() {
  const queryClient = useQueryClient()
  const [editingId, setEditingId] = useState<string | null>(null)
  const rooms = useQuery({ queryKey: ['rooms'], queryFn: roomApi.list })
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ['rooms'] })
  const create = useMutation({ mutationFn: roomApi.create, onSuccess })
  const update = useMutation({ mutationFn: roomApi.update, onSuccess })

  return (
    <>
      <h1>Phòng học</h1>
      <section className="card">
        <h2>Thêm phòng</h2>
        <form
          className="inline-form"
          onSubmit={(event) => {
            const form = event.currentTarget
            const { name, capacity } = readForm(event)
            create.mutate({ name, capacity: Number(capacity) }, { onSuccess: () => form.reset() })
          }}
        >
          <RoomFields />
          <button type="submit" className="btn" disabled={create.isPending}>
            {create.isPending ? 'Đang thêm…' : 'Thêm phòng'}
          </button>
        </form>
        <ErrorAlert error={create.error} />
      </section>

      <section className="card">
        <h2>Danh sách phòng</h2>
        <ErrorAlert error={update.error} />
        <QueryState query={rooms} empty="Chưa có phòng nào.">
          {(items) => (
            <ul className="list">
              {items.map((room) =>
                room.id === editingId ? (
                  <li key={room.id}>
                    <form
                      className="inline-form"
                      onSubmit={(event) => {
                        const { name, capacity } = readForm(event)
                        update.mutate(
                          { id: room.id, name, capacity: Number(capacity) },
                          { onSuccess: () => setEditingId(null) },
                        )
                      }}
                    >
                      <RoomFields room={room} />
                      <button type="submit" className="btn" disabled={update.isPending}>
                        Lưu
                      </button>
                      <button type="button" className="btn btn-secondary" onClick={() => setEditingId(null)}>
                        Bỏ qua
                      </button>
                    </form>
                  </li>
                ) : (
                  <li key={room.id}>
                    <div>
                      <strong>{room.name}</strong>
                      {room.status === 'ARCHIVED' && <span className="badge">Đã lưu trữ</span>}
                      <small className="muted">Sức chứa {room.capacity} người</small>
                    </div>
                    <div className="actions">
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => setEditingId(room.id)}
                        aria-label={`Sửa ${room.name}`}
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={update.isPending}
                        onClick={() =>
                          update.mutate({ id: room.id, status: room.status === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE' })
                        }
                        aria-label={`${room.status === 'ACTIVE' ? 'Lưu trữ' : 'Khôi phục'} ${room.name}`}
                      >
                        {room.status === 'ACTIVE' ? 'Lưu trữ' : 'Khôi phục'}
                      </button>
                    </div>
                  </li>
                ),
              )}
            </ul>
          )}
        </QueryState>
      </section>
    </>
  )
}

function RoomFields({ room }: { room?: Room }) {
  return (
    <>
      <Field label="Tên phòng" name="name" required maxLength={80} autoComplete="off" defaultValue={room?.name} />
      <Field label="Sức chứa" name="capacity" type="number" required min={1} max={1000} defaultValue={room?.capacity} />
    </>
  )
}
