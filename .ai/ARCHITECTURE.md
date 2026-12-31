# Architecture – Frontend

- React 19 + TypeScript + Vite 8, SPA with React Router 7 (`src/app/router.tsx`). `page()` downloads a page when it is
  opened; only login, overview and the layout are in the first bundle.
- Server state via TanStack Query; HTTP via a single Axios instance `src/lib/api/client.ts`
  (base URL `/api`, proxied to the backend in dev). Backend errors follow `ApiError`.
- Session: the access token lives in memory in `client.ts`; the refresh token is an HttpOnly cookie. A 401 triggers one
  shared refresh and one retry. If another tab switched organization, the page reloads.
- Route guards (`features/auth/guards.tsx`) and menus only hide screens; the backend enforces permissions.
- Public admissions pages (`/enroll/:slug`) work without a session: calls to `/public/*` send no access token.
- Show errors with `getErrorMessage`, which translates the backend `code`. Add new codes to `MESSAGES`.
- Menu: `layouts/menu.ts` is the only list of menu items per role; `tab: true` puts an item in the bottom bar of a
  phone, everything else is on `/more`. List only what is built.
- Styles: `styles/index.css` has variables and shared parts; `shell.css`, `schedule.css`, `attendance.css`, `tuition.css`,
  `payments.css` are imported after it in `main.tsx` because they refine it. Colours of subjects come from `features/schedule/hue.ts`.
- Icons: `public/icons.svg` (Lucide, ISC licence) through `components/Icon`.
- Lessons: the query keys start with `sessions`; `useRefreshLessons` refreshes all of them after a change.
- Tuition: amounts are whole đồng (`lib/money.ts`) and come from the server; the browser only adds up the ticked classes
  and shows an example of a discount. `useRefreshTuition` refreshes every query that shows money. Saving sends the amount
  the owner saw (`expectedTotal`, `expectedRemaining`), so the server can refuse when it is no longer true.
- Bank transfers: the server matches them with invoices; the screens in `features/payments` show what it could not decide.
  `describe.ts` turns the state of a transfer into its badge and button. Lists of transfers are never taken from the cache
  (`staleTime: 0`), because money arrives while nobody clicks. The number beside "Thanh toán" uses the same query.
- Invoices and receipts are printed with `@media print` in `tuition.css`; there is no PDF code.
- Shared list parts: `PagedList` + `useSearch` for server-paged search, `QueryState` for short lists.
- Structure: `app/` (providers, router), `layouts/`, `pages/`, `features/<module>/` (hooks + API calls + components),
  `lib/`, `styles/`. Responsive from 360px.
- Tests: Vitest + Testing Library; lint: oxlint.
