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

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
}

/** Today in Vietnam as YYYY-MM-DD, the format of date inputs and of the API. */
export function today(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })
}
