import { useEffect, useRef, useState } from 'react'
import { getErrorCode, getErrorMessage } from '../../lib/api/client'
import { fileApi, MAX_FILE_BYTES, MAX_FILES, type StoredFile } from './api'
import { formatSize, problemOf } from './describe'
import { shrinkPicture } from './shrinkPicture'

export interface Upload {
  key: string
  name: string
  /** Set once the file is on the server. */
  stored?: StoredFile
  /** Sent part, 0 to 1. */
  progress: number
  error?: string
  /** Sends the file again; missing when it would be refused again. */
  retry?: () => void
}

/** Codes of refusals that a second try does not change. */
const FINAL = ['FILE_TYPE_NOT_ALLOWED', 'FILE_TOO_LARGE']

/**
 * The files of a form. They go to the server one after another as soon as they are chosen, so the form itself only
 * sends their ids.
 */
export function useUploads(attached: StoredFile[] = [], max = MAX_FILES) {
  const [items, setItems] = useState<Upload[]>(() =>
    attached.map((stored) => ({ key: stored.id, name: stored.name, stored, progress: 1 })),
  )
  const [refused, setRefused] = useState(0)
  const chosen = useRef(0)
  const queue = useRef(Promise.resolve())
  const running = useRef(new Map<string, AbortController>())

  useEffect(() => {
    const controllers = running.current
    return () => controllers.forEach((controller) => controller.abort())
  }, [])

  const change = (key: string, changes: Partial<Upload>) =>
    setItems((all) => all.map((item) => (item.key === key ? { ...item, ...changes } : item)))

  const send = (key: string, file: File) => {
    const controller = new AbortController()
    const { signal } = controller
    running.current.set(key, controller)
    change(key, { progress: 0, error: undefined, retry: undefined })
    // One at a time: a phone could not hold ten opened pictures, and a broken connection costs only one file.
    queue.current = queue.current.then(async () => {
      if (signal.aborted) return
      try {
        const ready = await shrinkPicture(file)
        if (ready.size > MAX_FILE_BYTES) {
          change(key, { error: `Ảnh nặng ${formatSize(ready.size)}, quá mức ${formatSize(MAX_FILE_BYTES)}.` })
          return
        }
        const stored = await fileApi.upload({ file: ready, signal, onProgress: (progress) => change(key, { progress }) })
        change(key, { stored, progress: 1 })
      } catch (error) {
        if (signal.aborted) return
        const final = FINAL.includes(getErrorCode(error) ?? '')
        change(key, { error: getErrorMessage(error), retry: final ? undefined : () => send(key, file) })
      } finally {
        running.current.delete(key)
      }
    })
  }

  const busy = items.some((item) => !item.stored && !item.error)
  const failed = items.some((item) => item.error)
  return {
    items,
    /** How many of the files chosen last did not fit any more. */
    refused,
    full: items.length >= max,
    max,
    /** Why the form cannot be sent yet. */
    notReady: busy
      ? 'Đang tải tệp lên…'
      : failed
        ? 'Có tệp chưa tải lên được. Hãy thử lại hoặc gỡ tệp đó.'
        : undefined,
    ids: items.flatMap((item) => item.stored?.id ?? []),
    add: (files: File[]) => {
      const fitting = files.slice(0, max - items.length)
      setRefused(files.length - fitting.length)
      const added = fitting.map((file) => ({ key: `new-${chosen.current++}`, file, problem: problemOf(file) }))
      setItems((all) => [
        ...all,
        ...added.map(({ key, file, problem }) => ({ key, name: file.name, progress: 0, error: problem })),
      ])
      for (const { key, file, problem } of added) if (!problem) send(key, file)
    },
    remove: (key: string) => {
      running.current.get(key)?.abort()
      running.current.delete(key)
      setRefused(0)
      setItems((all) => all.filter((item) => item.key !== key))
    },
  }
}

export type Uploads = ReturnType<typeof useUploads>
