import { routes } from '@/config/routes'

/**
 * The welcome tour. Each stop points at one `data-tour="…"` element on one
 * page (`path`). The highlighted element works as normal: tapping + opens
 * the new-task modal, and the tour follows to the stops on that page.
 * A stop whose element never shows up (e.g. no tasks yet) is skipped.
 * `select`: the tour clicks the element itself (a Settings tab), so what it
 * explains is on screen. `avoid`: keep the card off this element (the
 * Settings panel), so the tab's content stays readable.
 */
export const TOUR_STEPS = [
  {
    path: routes.home,
    target: 'new-task',
    title: 'Add a task',
    text: 'Tap + to start a new task.',
  },
  {
    path: routes.newTask,
    target: 'task-title',
    title: 'Name it',
    text: 'Type what you need to do.',
  },
  {
    path: routes.newTask,
    target: 'task-details',
    title: 'Add details',
    text: 'Pick a date, a reminder, a priority or a list. Try one now.',
  },
  {
    path: routes.newTask,
    target: 'task-notes',
    title: 'Add notes',
    text: 'Write any extra details here, like a phone number or a link.',
  },
  {
    path: routes.newTask,
    target: 'task-color',
    title: 'Pick a colour',
    text: 'Give the task a soft colour so it stands out in your list.',
  },
  {
    path: routes.newTask,
    target: 'task-save',
    title: 'Save it',
    text: 'Tap Add task to save it. Or tap Next to skip.',
  },
  {
    path: routes.home,
    target: 'task',
    title: 'Your task',
    text: 'Tap the circle when it’s done. Tap the task to open it and make changes.',
  },
  {
    path: routes.home,
    target: 'organize',
    title: 'Sort and filter',
    text: 'Try it: group tasks by day, list or priority, or filter them.',
  },
  {
    path: routes.home,
    target: 'layout',
    title: 'List or grid',
    text: 'Try it: switch between rows and cards.',
  },
  {
    path: routes.home,
    target: 'search',
    title: 'Search',
    text: 'Tap to search your tasks.',
  },
  {
    path: routes.search,
    target: 'search-input',
    title: 'Find anything',
    text: 'Type a word from a task’s title.',
  },
  {
    path: routes.home,
    target: 'shield',
    title: 'Hide your screen',
    text: 'One tap hides your tasks. Add a PIN in Settings to lock them.',
  },
  {
    path: routes.home,
    target: 'notifications',
    title: 'Notifications',
    text: 'Your reminders show up here.',
  },
  {
    path: routes.home,
    target: 'trash',
    title: 'Trash',
    text: 'Deleted tasks wait here, so you can bring them back.',
  },
  {
    path: routes.home,
    target: 'nav',
    title: 'Arrange the bar',
    text: 'Press and drag any icon to move it where you like.',
  },
  {
    path: routes.home,
    target: 'settings',
    title: 'Settings',
    text: 'Tap to open Settings.',
  },
  {
    path: routes.settings,
    target: 'settings-tab-general',
    select: true,
    avoid: 'settings-panel',
    title: 'General',
    text: 'Choose the first day of the week, how tasks are grouped, the time format and where new tasks go. You can start this tour again here.',
  },
  {
    path: routes.settings,
    target: 'settings-tab-appearance',
    select: true,
    avoid: 'settings-panel',
    title: 'Appearance',
    text: 'Pick a light or dark theme, where the menu bar sits, and which details show on your tasks.',
  },
  {
    path: routes.settings,
    target: 'settings-tab-reminders',
    select: true,
    avoid: 'settings-panel',
    title: 'Reminders',
    text: 'Turn on notifications, set your morning reminder time, and pick the alarm sound.',
  },
  {
    path: routes.settings,
    target: 'settings-tab-lists',
    select: true,
    avoid: 'settings-panel',
    title: 'Lists',
    text: 'Make new lists, and rename, colour or delete the ones you have.',
  },
  {
    path: routes.settings,
    target: 'settings-tab-shield',
    select: true,
    avoid: 'settings-panel',
    title: 'Shield',
    text: 'Set a PIN, so only you can open your tasks after you hide them.',
  },
  {
    path: routes.settings,
    target: 'settings-tab-trash',
    select: true,
    avoid: 'settings-panel',
    title: 'Trash',
    text: 'Choose when finished tasks go to Trash, and how long Trash keeps them.',
  },
  {
    path: routes.settings,
    target: 'settings-tab-account',
    select: true,
    avoid: 'settings-panel',
    title: 'Account',
    text: 'See your name and email, and sign out.',
  },
] as const

export type TourStep = (typeof TOUR_STEPS)[number]

/** Where each stop happens, for the step list. */
export const TOUR_PAGE_NAMES: Record<string, string> = {
  [routes.home]: 'Tasks',
  [routes.newTask]: 'New task',
  [routes.search]: 'Search',
  [routes.settings]: 'Settings',
}
