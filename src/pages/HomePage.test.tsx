import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../app/router'
import { apiClient } from '../lib/api/client'

function renderAt(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

describe('HomePage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows backend status when health check succeeds', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { status: 'UP', service: 'tutorhub-backend', timestamp: '2026-12-28T00:00:00Z' },
    })
    renderAt('/')
    expect(await screen.findByText('UP · tutorhub-backend')).toBeInTheDocument()
  })

  it('shows an error when backend is unreachable', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(new Error('network'))
    renderAt('/')
    expect(await screen.findByText(/Lỗi:/)).toBeInTheDocument()
  })

  it('renders 404 page for unknown routes', () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: {} })
    renderAt('/khong-ton-tai')
    expect(screen.getByText(/404/)).toBeInTheDocument()
  })
})
