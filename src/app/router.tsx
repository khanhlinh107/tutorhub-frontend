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
import { ClassDetailPage } from '../pages/ClassDetailPage'
import { ClassesPage } from '../pages/ClassesPage'
import { EnrollPage } from '../pages/EnrollPage'
import { EnrollVerifyPage } from '../pages/EnrollVerifyPage'
import { GuardiansPage } from '../pages/GuardiansPage'
import { HomePage } from '../pages/HomePage'
import { ImportStudentsPage } from '../pages/ImportStudentsPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { OrganizationPage } from '../pages/OrganizationPage'
import { RegistrationsPage } from '../pages/RegistrationsPage'
import { RoomsPage } from '../pages/RoomsPage'
import { StatusPage } from '../pages/StatusPage'
import { StudentDetailPage } from '../pages/StudentDetailPage'
import { StudentsPage } from '../pages/StudentsPage'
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
      { path: 'enroll/:slug', element: <EnrollPage /> },
      { path: 'enroll/:slug/verify', element: <EnrollVerifyPage /> },
      { path: 'status', element: <StatusPage /> },
      { element: <RequireAuth />, children: [{ index: true, element: <HomePage /> }] },
      {
        element: <RequireAuth roles={['OWNER', 'TEACHER', 'PARENT', 'STUDENT']} />,
        children: [{ path: 'students/:id', element: <StudentDetailPage /> }],
      },
      {
        element: <RequireAuth roles={['OWNER', 'TEACHER']} />,
        children: [
          { path: 'classes', element: <ClassesPage /> },
          { path: 'classes/:id', element: <ClassDetailPage /> },
          { path: 'students', element: <StudentsPage /> },
        ],
      },
      {
        element: <RequireAuth roles={['OWNER']} />,
        children: [
          { path: 'organization', element: <OrganizationPage /> },
          { path: 'registrations', element: <RegistrationsPage /> },
          { path: 'students/import', element: <ImportStudentsPage /> },
          { path: 'guardians', element: <GuardiansPage /> },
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
