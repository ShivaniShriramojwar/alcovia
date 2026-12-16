import { z } from "zod";
import { NOTIFICATION_CHANNELS, NOTIFICATION_STATUSES } from "./notification.types.js";
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid identifier");
export const notificationIdParams = { params: z.object({ notificationId: objectId }) };
export const studentNotificationParams = { params: z.object({ studentId: objectId }), query: z.object({ page: z.coerce.number().int().positive().default(1), limit: z.coerce.number().int().min(1).max(100).default(20) }) };
export const listNotificationsSchema = { query: z.object({ status: z.enum(NOTIFICATION_STATUSES).optional(), channel: z.enum(NOTIFICATION_CHANNELS).optional(), from: z.coerce.date().optional(), to: z.coerce.date().optional(), page: z.coerce.number().int().positive().default(1), limit: z.coerce.number().int().min(1).max(100).default(20) }) };
