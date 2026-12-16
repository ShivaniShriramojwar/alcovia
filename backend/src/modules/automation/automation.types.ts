import type { Types } from "mongoose";
import type { AutomationTriggerEvent } from "../../shared/events/domain-events.js";
import type { NotificationChannel } from "../notifications/notification.types.js";
export const AUTOMATION_STATUSES = ["DRAFT", "ACTIVE", "PAUSED", "COMPLETED", "CANCELLED", "FAILED"] as const;
export type AutomationStatus = (typeof AUTOMATION_STATUSES)[number];
export const CONDITION_FIELDS = ["onboardingStage", "paymentStatus", "trialExpiresAt", "lastStudyLogAt", "reminderCount"] as const;
export type ConditionField = (typeof CONDITION_FIELDS)[number];
export type ConditionOperator = "EQUALS" | "NOT_EQUALS" | "LESS_THAN" | "GREATER_THAN" | "OLDER_THAN_HOURS" | "WITHIN_HOURS";
export interface AutomationCondition { field: ConditionField; operator: ConditionOperator; value: string | number; }
export interface AutomationRule { logic: "AND" | "OR"; conditions: AutomationCondition[]; }
export type AutomationAction =
  | { type: "SEND_NOTIFICATION"; templateKey: string; channel: NotificationChannel; fallbackChannel?: NotificationChannel }
  | { type: "SCHEDULE_REMINDER"; maxReminders?: number }
  | { type: "CANCEL_REMINDER" }
  | { type: "ESCALATE_TO_CRO"; templateKey: string }
  | { type: "UPDATE_EXECUTION_STATE"; state: string }
  | { type: "COMPLETE_AUTOMATION" }
  | { type: "PAUSE_AUTOMATION" };
export interface AutomationDefinition { _id: Types.ObjectId; name: string; description: string; status: AutomationStatus; version: number; trigger: AutomationTriggerEvent; rule: AutomationRule; actions: AutomationAction[]; schedule: { intervalHours: number; maxReminders: number; timezone: "Asia/Kolkata"; quietStartHour: number; quietEndHour: number }; createdBy: Types.ObjectId; createdAt: Date; updatedAt: Date; }
export interface AutomationExecution { _id: Types.ObjectId; automationId: Types.ObjectId; automationVersion: number; eventId: string; studentId: Types.ObjectId; status: "RUNNING" | "COMPLETED" | "FAILED" | "SKIPPED" | "PAUSED"; state: string | null; input: Record<string, unknown>; error: string | null; startedAt: Date; completedAt: Date | null; createdAt: Date; updatedAt: Date; }
