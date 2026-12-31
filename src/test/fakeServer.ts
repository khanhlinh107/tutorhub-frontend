import { AxiosError, type AxiosProgressEvent, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { apiClient, setSession } from '../lib/api/client'

type Reply = { status?: number; data?: unknown }
export type Handler = (request: {
  body: unknown
  params: unknown
  token: string | undefined
  /** Tells the page which part of an upload has arrived, 0 to 1. */
  onProgress: (part: number) => void
}) => Reply | Promise<Reply>

/**
 * Replaces only the network layer, so interceptors, refresh and error handling run for real.
 * Handlers are keyed by "METHOD /path"; an unknown call answers 404.
 */
export function fakeServer(handlers: Record<string, Handler>) {
  const calls: string[] = []
  setSession(null)
  apiClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const key = `${config.method?.toUpperCase()} ${config.url}`
    calls.push(key)
    const authorization = config.headers.get('Authorization')
    const { status = 200, data = {} } = (await handlers[key]?.({
      body: typeof config.data === 'string' ? JSON.parse(config.data) : config.data,
      params: config.params,
      token: typeof authorization === 'string' ? authorization.replace('Bearer ', '') : undefined,
      onProgress: (progress) => config.onUploadProgress?.({ progress } as AxiosProgressEvent),
    })) ?? { status: 404, data: { code: 'NOT_FOUND' } }
    const response = { data, status, statusText: '', headers: {}, config } as AxiosResponse
    if (status >= 400) throw new AxiosError('HTTP error', undefined, config, null, response)
    return response
  }
  return calls
}

export const token = (accessToken: string, membershipId: string | null = 'm1') => ({
  accessToken,
  expiresIn: 900,
  membershipId,
})
