import type { ComponentType } from 'react'
import { createBrowserRouter, type RouteObject } from 'react-router-dom'
import { GuestOnly, RequireAuth } from '../features/auth/guards'
import { AppLayout } from '../layouts/AppLayout'
import { LoginPage } from '../pages/auth/LoginPage'
import { HomePage } from '../pages/HomePage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { PageError } from '../pages/PageError'

/** Downloads the code of a page when it is opened for the first time. */
const page = <Name extends string>(load: () => Promise<Record<Name, ComponentType>>, name: Name) => ({
  lazy: async () => ({ Component: (await load())[name] }),
})

const guestPages: RouteObject[] = [
  { path: 'login', element: <LoginPage /> },
  { path: 'register', ...page(() => import('../pages/auth/RegisterPage'), 'RegisterPage') },
  { path: 'forgot-password', ...page(() => import('../pages/auth/ForgotPasswordPage'), 'ForgotPasswordPage') },
]

// Links from emails must work whether or not someone is logged in on this device.
const openPages: RouteObject[] = [
  { path: 'verify-email', ...page(() => import('../pages/auth/VerifyEmailPage'), 'VerifyEmailPage') },
  { path: 'reset-password', ...page(() => import('../pages/auth/ResetPasswordPage'), 'ResetPasswordPage') },
  { path: 'accept-invitation', ...page(() => import('../pages/auth/AcceptInvitationPage'), 'AcceptInvitationPage') },
  { path: 'enroll/:slug', ...page(() => import('../pages/EnrollPage'), 'EnrollPage') },
  { path: 'enroll/:slug/verify', ...page(() => import('../pages/EnrollVerifyPage'), 'EnrollVerifyPage') },
  { path: 'status', ...page(() => import('../pages/StatusPage'), 'StatusPage') },
]

const classTabs: RouteObject[] = [
  { index: true, ...page(() => import('../pages/class/ClassStudentsPage'), 'ClassStudentsPage') },
  { path: 'schedule', ...page(() => import('../pages/class/ClassSchedulePage'), 'ClassSchedulePage') },
  { path: 'attendance', ...page(() => import('../pages/class/ClassAttendancePage'), 'ClassAttendancePage') },
  { path: 'assignments', ...page(() => import('../pages/class/ClassAssignmentsPage'), 'ClassAssignmentsPage') },
  { path: 'materials', ...page(() => import('../pages/class/ClassMaterialsPage'), 'ClassMaterialsPage') },
  {
    element: <RequireAuth roles={['OWNER']} />,
    children: [
      { path: 'tuition', ...page(() => import('../pages/class/ClassTuitionPage'), 'ClassTuitionPage') },
      { path: 'settings', ...page(() => import('../pages/class/ClassSettingsPage'), 'ClassSettingsPage') },
    ],
  },
]

const teachingPages: RouteObject[] = [
  { path: 'classes', ...page(() => import('../pages/ClassesPage'), 'ClassesPage') },
  { path: 'classes/:id', ...page(() => import('../pages/class/ClassLayout'), 'ClassLayout'), children: classTabs },
  { path: 'schedule', ...page(() => import('../pages/SchedulePage'), 'SchedulePage') },
  { path: 'attendance', ...page(() => import('../pages/AttendancePage'), 'AttendancePage') },
  { path: 'attendance/:id', ...page(() => import('../pages/AttendanceSheetPage'), 'AttendanceSheetPage') },
  { path: 'assignments', ...page(() => import('../pages/AssignmentsPage'), 'AssignmentsPage') },
  { path: 'assignments/new', ...page(() => import('../pages/NewAssignmentPage'), 'NewAssignmentPage') },
  { path: 'assignments/:id', ...page(() => import('../pages/AssignmentPage'), 'AssignmentPage') },
  { path: 'assignments/:id/edit', ...page(() => import('../pages/EditAssignmentPage'), 'EditAssignmentPage') },
  { path: 'submissions/:id', ...page(() => import('../pages/SubmissionPage'), 'SubmissionPage') },
  { path: 'materials', ...page(() => import('../pages/MaterialsPage'), 'MaterialsPage') },
  { path: 'students', ...page(() => import('../pages/StudentsPage'), 'StudentsPage') },
]

const studentPages: RouteObject[] = [
  {
    path: 'my',
    ...page(() => import('../pages/my/MyLayout'), 'MyLayout'),
    children: [
      { path: 'schedule', ...page(() => import('../pages/my/MySchedulePage'), 'MySchedulePage') },
      { path: 'homework', ...page(() => import('../pages/my/MyHomeworkPage'), 'MyHomeworkPage') },
      { path: 'homework/:id', ...page(() => import('../pages/my/MyAssignmentPage'), 'MyAssignmentPage') },
      { path: 'materials', ...page(() => import('../pages/my/MyMaterialsPage'), 'MyMaterialsPage') },
    ],
  },
]

const ownerPages: RouteObject[] = [
  {
    path: 'organization',
    ...page(() => import('../pages/organization/OrganizationLayout'), 'OrganizationLayout'),
    children: [
      { index: true, ...page(() => import('../pages/organization/OrganizationPage'), 'OrganizationPage') },
      { path: 'connections', ...page(() => import('../pages/organization/ConnectionsPage'), 'ConnectionsPage') },
    ],
  },
  { path: 'registrations', ...page(() => import('../pages/RegistrationsPage'), 'RegistrationsPage') },
  { path: 'students/import', ...page(() => import('../pages/ImportStudentsPage'), 'ImportStudentsPage') },
  { path: 'guardians', ...page(() => import('../pages/GuardiansPage'), 'GuardiansPage') },
  { path: 'teachers', ...page(() => import('../pages/TeachersPage'), 'TeachersPage') },
  { path: 'rooms', ...page(() => import('../pages/RoomsPage'), 'RoomsPage') },
  { path: 'invoices', ...page(() => import('../pages/InvoicesPage'), 'InvoicesPage') },
  { path: 'invoices/new', ...page(() => import('../pages/InvoiceBatchPage'), 'InvoiceBatchPage') },
  { path: 'invoices/new/:classId', ...page(() => import('../pages/InvoicePreviewPage'), 'InvoicePreviewPage') },
  { path: 'invoices/:id', ...page(() => import('../pages/InvoicePage'), 'InvoicePage') },
  { path: 'payments', ...page(() => import('../pages/PaymentsPage'), 'PaymentsPage') },
  { path: 'receipts/:id', ...page(() => import('../pages/ReceiptPage'), 'ReceiptPage') },
]

const pages: RouteObject[] = [
  { element: <GuestOnly />, children: guestPages },
  ...openPages,
  {
    element: <RequireAuth />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'more', ...page(() => import('../pages/MorePage'), 'MorePage') },
    ],
  },
  {
    element: <RequireAuth roles={['OWNER', 'TEACHER', 'PARENT', 'STUDENT']} />,
    children: [{ path: 'students/:id', ...page(() => import('../pages/StudentDetailPage'), 'StudentDetailPage') }],
  },
  { element: <RequireAuth roles={['STUDENT']} />, children: studentPages },
  { element: <RequireAuth roles={['OWNER', 'TEACHER']} />, children: teachingPages },
  { element: <RequireAuth roles={['OWNER']} />, children: ownerPages },
  {
    element: <RequireAuth roles={['SUPER_ADMIN']} />,
    children: [
      {
        path: 'admin/organizations',
        ...page(() => import('../pages/AdminOrganizationsPage'), 'AdminOrganizationsPage'),
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppLayout />,
    hydrateFallbackElement: <p className="app-main muted">Đang tải…</p>,
    // Inside the layout, so the menu stays when a page breaks.
    children: [{ errorElement: <PageError />, children: pages }],
  },
]

export const router = createBrowserRouter(routes)
