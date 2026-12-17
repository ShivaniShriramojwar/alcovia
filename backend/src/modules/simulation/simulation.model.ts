import { model, Schema, type Types } from "mongoose";

export interface SimulationReminder {
  sourceReminderId: Types.ObjectId;
  studentId: Types.ObjectId;
  onboardingId: Types.ObjectId;
  stage: string;
  status: "SCHEDULED" | "CANCELLED" | "COMPLETED";
  reminderCount: number;
  maxReminders: number;
  intervalHours: number;
  nextRunAt: Date;
  escalationTriggered: boolean;
}
export interface SimulationActivity {
  simulatedAt: Date;
  event: string;
  result: string;
  originalDueAt: Date | null;
  processingAt: Date | null;
  reminderId: Types.ObjectId | null;
  notificationId: Types.ObjectId | null;
}
export interface SimulationRunRecord {
  _id: Types.ObjectId;
  studentId: Types.ObjectId;
  createdBy: Types.ObjectId;
  status: "ACTIVE" | "PAUSED" | "RESET";
  initialAt: Date;
  currentAt: Date;
  processing: boolean;
  reminders: SimulationReminder[];
  activity: SimulationActivity[];
  createdAt: Date;
  updatedAt: Date;
}
const reminder = new Schema<SimulationReminder>({
  sourceReminderId: { type: Schema.Types.ObjectId, required: true },
  studentId: { type: Schema.Types.ObjectId, required: true },
  onboardingId: { type: Schema.Types.ObjectId, required: true },
  stage: { type: String, required: true },
  status: { type: String, enum: ["SCHEDULED", "CANCELLED", "COMPLETED"], default: "SCHEDULED" },
  reminderCount: { type: Number, default: 0 },
  maxReminders: { type: Number, required: true },
  intervalHours: { type: Number, required: true },
  nextRunAt: { type: Date, required: true },
  escalationTriggered: { type: Boolean, default: false },
}, { _id: false });
const activity = new Schema<SimulationActivity>({
  simulatedAt: { type: Date, required: true },
  event: { type: String, required: true },
  result: { type: String, required: true },
  originalDueAt: { type: Date, default: null },
  processingAt: { type: Date, default: null },
  reminderId: { type: Schema.Types.ObjectId, default: null },
  notificationId: { type: Schema.Types.ObjectId, default: null },
}, { _id: false });
const schema = new Schema<SimulationRunRecord>({
  studentId: { type: Schema.Types.ObjectId, required: true, index: true },
  createdBy: { type: Schema.Types.ObjectId, required: true },
  status: { type: String, enum: ["ACTIVE", "PAUSED", "RESET"], default: "ACTIVE", index: true },
  initialAt: { type: Date, required: true },
  currentAt: { type: Date, required: true },
  processing: { type: Boolean, default: false },
  reminders: { type: [reminder], default: [] },
  activity: { type: [activity], default: [] },
}, { timestamps: true });
schema.index({ status: 1, createdAt: -1 });
export const SimulationRunModel = model<SimulationRunRecord>("SimulationRun", schema);
