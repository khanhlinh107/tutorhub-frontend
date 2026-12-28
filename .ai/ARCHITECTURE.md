# Architecture – Frontend

- React 19 + TypeScript + Vite 8, SPA with React Router 7 (`src/app/router.tsx`).
- Server state via TanStack Query; HTTP via a single Axios instance `src/lib/api/client.ts`
  (base URL `/api`, proxied to the backend in dev). Backend errors follow `ApiError`.
- Structure: `app/` (providers, router), `layouts/`, `pages/`, `features/<module>/` (hooks + API calls + components),
  `lib/`, `styles/`. Responsive from 360px.
- Tests: Vitest + Testing Library; lint: oxlint.
