import type { FormEvent } from 'react'

/** Reads a submitted form as trimmed strings. Passwords keep their spaces. */
export function readForm(event: FormEvent<HTMLFormElement>): Record<string, string> {
  event.preventDefault()
  return Object.fromEntries(
    [...new FormData(event.currentTarget)].map(([key, value]) => [
      key,
      key === 'password' ? String(value) : String(value).trim(),
    ]),
  )
}

// en-CA writes YYYY-MM-DD, the format of date inputs and of the API.
const vietnamDay = (time: Date) => time.toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })

/** 02/02/2027, in Vietnam time. */
export function formatDate(iso: string): string {
  return vietnamDay(new Date(iso)).split('-').reverse().join('/')
}

export function formatDateTime(iso: string): string {
  const time = new Date(iso).toLocaleTimeString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
  })
  return `${formatDate(iso)} ${time}`
}

export const today = () => vietnamDay(new Date())

export const thisMonth = () => today().slice(0, 7)
