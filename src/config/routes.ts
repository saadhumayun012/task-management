/** Every internal URL in one place — no string paths scattered in components. */
export const routes = {
  home: '/',
  tiles: '/tiles',
  newTask: '/tasks/new',
  task: (id: string) => `/tasks/${id}`,
  notifications: '/notifications',
  settings: '/settings',
  trash: '/trash',
  signIn: '/sign-in',
  signUp: '/sign-up',
} as const

export const publicRoutes: readonly string[] = [routes.signIn, routes.signUp]
