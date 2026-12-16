import { model, Schema } from "mongoose";
import type { AutomationExecution } from "./automation.types.js";
const schema = new Schema<AutomationExecution>({ automationId: { type: Schema.Types.ObjectId, ref: "Automation", required: true, index: true }, automationVersion: { type: Number, required: true }, eventId: { type: String, required: true }, studentId: { type: Schema.Types.ObjectId, ref: "StudentProfile", required: true, index: true }, status: { type: String, enum: ["RUNNING", "COMPLETED", "FAILED", "SKIPPED", "PAUSED"], required: true }, state: { type: String, default: null }, input: { type: Schema.Types.Mixed, default: {} }, error: { type: String, default: null }, startedAt: { type: Date, required: true }, completedAt: { type: Date, default: null } }, { timestamps: true });
schema.index({ automationId: 1, eventId: 1 }, { unique: true });
export const AutomationExecutionModel = model<AutomationExecution>("AutomationExecution", schema);
