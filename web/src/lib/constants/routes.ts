export const ROUTES = {
  LOGIN: '/login',
  REGISTER: '/register',
  DASHBOARD: '/dashboard',
  MONTHLY: '/monthly',
  MONTHLY_DETAIL: (month: string) => `/monthly/${month}`,
  EXPENSES: '/expenses',
  FAMILY: '/family',
  FAMILY_MEMBERS: '/family/members',
  PROFILE: '/profile',
  SETTINGS: '/settings',
  JOIN: (code: string) => `/join/${code}`,
} as const;
