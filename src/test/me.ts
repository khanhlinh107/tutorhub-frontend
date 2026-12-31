import type { Me, Role } from '../features/auth/api'

/** Somebody who is logged in to a sample organization. */
export const meAs = (role: Role): Me => ({
  id: 'u1',
  email: 'hoa@example.com',
  fullName: 'Cô Hoa',
  role,
  membershipId: 'm1',
  organization: {
    id: 'o1',
    name: 'Lớp Cô Hoa',
    model: 'SMALL_CLASS',
    plan: { code: 'FREE', endsAt: null, maxClasses: 2, maxStudents: 60, features: [] },
  },
  memberships: [{ id: 'm1', organizationId: 'o1', organizationName: 'Lớp Cô Hoa', role }],
})
