import { createBrowserRouter } from 'react-router-dom'
import { GuestOnly, RequireAuth } from '../features/auth/guards'
import { AppLayout } from '../layouts/AppLayout'
import { AdminOrganizationsPage } from '../pages/AdminOrganizationsPage'
import { AcceptInvitationPage } from '../pages/auth/AcceptInvitationPage'
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage'
import { LoginPage } from '../pages/auth/LoginPage'
import { RegisterPage } from '../pages/auth/RegisterPage'
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage'
import { VerifyEmailPage } from '../pages/auth/VerifyEmailPage'
import { HomePage } from '../pages/HomePage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { OrganizationPage } from '../pages/OrganizationPage'
import { RoomsPage } from '../pages/RoomsPage'
import { StatusPage } from '../pages/StatusPage'
import { TeachersPage } from '../pages/TeachersPage'

export const routes = [
  {
    path: '/',
    element: <AppLayout />,
    children: [
      {
        element: <GuestOnly />,
        children: [
          { path: 'login', element: <LoginPage /> },
          { path: 'register', element: <RegisterPage /> },
          { path: 'forgot-password', element: <ForgotPasswordPage /> },
        ],
      },
      // Email links must work whether or not someone is logged in on this device.
      { path: 'verify-email', element: <VerifyEmailPage /> },
      { path: 'reset-password', element: <ResetPasswordPage /> },
      { path: 'accept-invitation', element: <AcceptInvitationPage /> },
      { path: 'status', element: <StatusPage /> },
      { element: <RequireAuth />, children: [{ index: true, element: <HomePage /> }] },
      {
        element: <RequireAuth roles={['OWNER']} />,
        children: [
          { path: 'organization', element: <OrganizationPage /> },
          { path: 'teachers', element: <TeachersPage /> },
          { path: 'rooms', element: <RoomsPage /> },
        ],
      },
      {
        element: <RequireAuth roles={['SUPER_ADMIN']} />,
        children: [{ path: 'admin/organizations', element: <AdminOrganizationsPage /> }],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
