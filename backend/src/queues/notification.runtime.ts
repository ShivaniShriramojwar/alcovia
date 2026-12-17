import { closeNotificationQueue, monitorNotificationQueue } from "./notification.queue.js";
import { closeReminderQueue, monitorReminderQueue } from "./reminder.queue.js";
import { closeNotificationWorker, startNotificationWorker } from "./workers/notification.worker.js";
import { closeReminderWorker, startReminderWorker } from "./workers/reminder.worker.js";
import { dispatchNotificationOutbox, reminderService, setNotificationRuntimeActive } from "../modules/notifications/notification.service.js";
export const startNotificationRuntime = async () => { setNotificationRuntimeActive(true); monitorNotificationQueue(); monitorReminderQueue(); startNotificationWorker(); startReminderWorker(); await dispatchNotificationOutbox(); await reminderService.recover(); };
export const closeNotificationRuntime = async () => { setNotificationRuntimeActive(false); await Promise.allSettled([closeNotificationWorker(), closeReminderWorker()]); await Promise.allSettled([closeNotificationQueue(), closeReminderQueue()]); };
