import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { fakeServer } from '../test/fakeServer'
import { renderApp } from '../test/renderApp'

describe('StatusPage', () => {
  it('shows backend status when health check succeeds', async () => {
    fakeServer({ 'GET /health': () => ({ data: { status: 'UP', service: 'tutorhub-backend' } }) })
    renderApp('/status')
    expect(await screen.findByText('UP · tutorhub-backend')).toBeInTheDocument()
  })

  it('shows an error when the health check fails', async () => {
    fakeServer({ 'GET /health': () => ({ status: 500 }) })
    renderApp('/status')
    expect(await screen.findByText(/Lỗi:/)).toBeInTheDocument()
  })

  it('renders 404 page for unknown routes', () => {
    fakeServer({})
    renderApp('/khong-ton-tai')
    expect(screen.getByText(/404/)).toBeInTheDocument()
  })
})
