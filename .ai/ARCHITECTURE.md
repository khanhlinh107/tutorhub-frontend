# Architecture – Frontend

- React 19 + TypeScript + Vite 8, SPA with React Router 7 (`src/app/router.tsx`).
- Server state via TanStack Query; HTTP via a single Axios instance `src/lib/api/client.ts`
  (base URL `/api`, proxied to the backend in dev). Backend errors follow `ApiError`.
- Session: the access token lives in memory in `client.ts`; the refresh token is an HttpOnly cookie. A 401 triggers one
  shared refresh and one retry. If another tab switched organization, the page reloads.
- Route guards (`features/auth/guards.tsx`) and menus only hide screens; the backend enforces permissions.
- Public admissions pages (`/enroll/:slug`) work without a session: calls to `/public/*` send no access token.
- Show errors with `getErrorMessage`, which translates the backend `code`. Add new codes to `MESSAGES`.
- Shared list parts: `PagedList` + `useSearch` for server-paged search, `QueryState` for short lists.
- Structure: `app/` (providers, router), `layouts/`, `pages/`, `features/<module>/` (hooks + API calls + components),
  `lib/`, `styles/`. Responsive from 360px.
- Tests: Vitest + Testing Library; lint: oxlint.
