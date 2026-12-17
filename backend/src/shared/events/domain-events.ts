import { EventEmitter } from "node:events";

export const AUTOMATION_TRIGGER_EVENTS = ["PAYMENT_COMPLETED", "PAYMENT_PENDING", "TRIAL_ACTIVATED", "TRIAL_EXPIRING", "PARENT_FORM_PENDING", "PARENT_FORM_COMPLETED", "APP_ACTIVATION_PENDING", "STUDENT_ONBOARDING", "STUDENT_ACTIVATED", "STUDENT_INACTIVITY", "STUDENT_RESUMED_ACTIVITY", "MISSED_MENTOR_SESSION", "STUDY_MILESTONE_COMPLETED", "ENGAGEMENT_THRESHOLD_CROSSED", "QUESTION_SESSION_STARTED", "QUESTION_ANSWERED", "QUESTION_SKIPPED", "QUESTION_FLOW_COMPLETED"] as const;
export type AutomationTriggerEvent = (typeof AUTOMATION_TRIGGER_EVENTS)[number];
export interface DomainEvent { id: string; type: AutomationTriggerEvent; studentId: string; occurredAt: Date; data: Record<string, string | number | boolean | Date | null>; }
const emitter = new EventEmitter();
emitter.setMaxListeners(20);
export const domainEvents = {
  publish(event: DomainEvent): void { emitter.emit("domain-event", event); },
  subscribe(handler: (event: DomainEvent) => void | Promise<void>): () => void { const listener = (event: DomainEvent) => void Promise.resolve(handler(event)); emitter.on("domain-event", listener); return () => emitter.off("domain-event", listener); },
};
