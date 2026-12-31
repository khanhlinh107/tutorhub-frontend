import { addDays } from '../../lib/dates'

/** Moves the calendar by a week. `onChange` gets a day of the week to show, or nothing for this week. */
export function WeekButtons({ monday, onChange }: { monday: string; onChange: (day: string) => void }) {
  return (
    <div className="actions">
      {[
        { label: 'Tuần trước', day: addDays(monday, -7) },
        { label: 'Tuần này', day: '' },
        { label: 'Tuần sau', day: addDays(monday, 7) },
      ].map(({ label, day }) => (
        <button key={label} type="button" className="btn btn-secondary" onClick={() => onChange(day)}>
          {label}
        </button>
      ))}
    </div>
  )
}
