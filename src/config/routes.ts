/** Every internal URL in one place — no string paths scattered in components. */
export const routes = {
  home: '/',
  newTask: '/tasks/new',
  task: (id: string) => `/tasks/${id}`,
  notifications: '/notifications',
  settings: '/settings',
  trash: '/trash',
  search: '/search',
  signIn: '/sign-in',
  signUp: '/sign-up',
  forgotPassword: '/forgot-password',
} as const

export const publicRoutes: readonly string[] = [routes.signIn, routes.signUp, routes.forgotPassword]
