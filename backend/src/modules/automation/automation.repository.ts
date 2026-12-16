import { AutomationModel } from "./automation.model.js";
import { AutomationExecutionModel } from "./automation-execution.model.js";
import type { AutomationAction, AutomationDefinition, AutomationRule } from "./automation.types.js";
import type { AutomationTriggerEvent } from "../../shared/events/domain-events.js";
import type { AutomationStatus } from "./automation.types.js";
export const automationRepository = {
  list: () => AutomationModel.find().sort({ updatedAt: -1 }).exec(), findById: (id: string) => AutomationModel.findById(id).exec(),
  activeForTrigger: (trigger: AutomationTriggerEvent) => AutomationModel.find({ trigger, status: "ACTIVE" }).exec(),
  create: (input: { name: string; description: string; trigger: AutomationTriggerEvent; rule: AutomationRule; actions: AutomationAction[]; schedule: AutomationDefinition["schedule"]; createdBy: string }) => AutomationModel.create(input),
  async updateDraft(id: string, changes: Record<string, unknown>) { const item = await AutomationModel.findById(id).exec(); if (!item || (item.status !== "DRAFT" && item.status !== "PAUSED")) return null; item.set(changes); item.version += 1; return item.save(); },
  async setStatus(id: string, from: AutomationStatus[], status: AutomationStatus) { const item = await AutomationModel.findById(id).exec(); if (!item || !from.includes(item.status)) return null; item.status = status; return item.save(); },
  executions: (id: string, studentIds?: string[]) => AutomationExecutionModel.find({ automationId: id, ...(studentIds ? { studentId: { $in: studentIds } } : {}) }).sort({ createdAt: -1 }).exec(),
  claimExecution: async (input: { automationId: string; automationVersion: number; eventId: string; studentId: string; data: Record<string, unknown>; now: Date }) => { try { return await AutomationExecutionModel.create({ ...input, input: input.data, status: "RUNNING", startedAt: input.now }); } catch (error: unknown) { if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) return null; throw error; } },
  finishExecution: (id: string, status: string, changes: Record<string, unknown> = {}) => AutomationExecutionModel.findByIdAndUpdate(id, { $set: { status, completedAt: new Date(), ...changes } }, { returnDocument: "after" }).exec(),
};
