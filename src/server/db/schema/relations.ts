import { relations } from 'drizzle-orm'

import { users } from './auth'
import { pushSubscriptions } from './notifications'
import { lists, reminders, taskSteps, tasks, userSettings } from './tasks'

export const usersRelations = relations(users, ({ many, one }) => ({
  lists: many(lists),
  tasks: many(tasks),
  settings: one(userSettings),
  pushSubscriptions: many(pushSubscriptions),
}))

export const listsRelations = relations(lists, ({ one, many }) => ({
  user: one(users, { fields: [lists.userId], references: [users.id] }),
  tasks: many(tasks),
}))

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  user: one(users, { fields: [tasks.userId], references: [users.id] }),
  list: one(lists, { fields: [tasks.listId], references: [lists.id] }),
  steps: many(taskSteps),
  reminders: many(reminders),
}))

export const taskStepsRelations = relations(taskSteps, ({ one }) => ({
  task: one(tasks, { fields: [taskSteps.taskId], references: [tasks.id] }),
}))

export const remindersRelations = relations(reminders, ({ one }) => ({
  task: one(tasks, { fields: [reminders.taskId], references: [tasks.id] }),
}))

export const userSettingsRelations = relations(userSettings, ({ one }) => ({
  user: one(users, { fields: [userSettings.userId], references: [users.id] }),
}))

export const pushSubscriptionsRelations = relations(pushSubscriptions, ({ one }) => ({
  user: one(users, { fields: [pushSubscriptions.userId], references: [users.id] }),
}))
