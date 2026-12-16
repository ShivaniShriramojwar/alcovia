import { AppError } from "../../shared/errors/AppError.js";
import { croRepository } from "../cros/cro.repository.js";
import { onboardingService } from "../onboarding/onboarding.service.js";
import { studentRepository } from "../students/student.repository.js";
import { trialRepository } from "./trial.repository.js";
import { domainEvents } from "../../shared/events/domain-events.js";
const get = async (id: string) => { await trialRepository.expireDue(); const trial = await trialRepository.findById(id); if (!trial) throw new AppError("Trial was not found", 404, "TRIAL_NOT_FOUND"); return trial; };
export const trialService = {
  async create(input: { studentId: string; parentName: string; parentEmail: string; parentPhone: string; assignedCroId: string; durationDays: number }, userId: string) { const [student, cro] = await Promise.all([studentRepository.findById(input.studentId), croRepository.findRawById(input.assignedCroId)]); if (!student) throw new AppError("Student was not found", 404, "STUDENT_NOT_FOUND"); if (!cro?.isActive) throw new AppError("Active CRO was not found", 404, "CRO_NOT_FOUND"); return trialRepository.create({ ...input, userId }); },
  async list() { await trialRepository.expireDue(); return trialRepository.list(); }, get,
  async studentHistory(studentId: string) { await trialRepository.expireDue(); return trialRepository.studentHistory(studentId); },
  async activate(id: string) { const current = await get(id); if (current.status === "active") return current; if (current.status === "revoked") throw new AppError("Revoked trial cannot be activated", 409, "TRIAL_NOT_ACTIVATABLE"); const start = new Date(); const active = await trialRepository.setActive(id, start, new Date(start.getTime() + current.durationDays * 86_400_000)); if (!active) throw new AppError("Trial cannot be activated", 409, "TRIAL_NOT_ACTIVATABLE"); if (!active.onboardingInitiatedAt) { await onboardingService.initiate({ studentId: active.studentId.toString(), sourceType: "trial", sourceId: active._id.toString(), idempotencyKey: `trial:${active._id}` }); await trialRepository.markOnboarding(active._id.toString()); } domainEvents.publish({ id: `trial-activated:${active._id}`, type: "TRIAL_ACTIVATED", studentId: active.studentId.toString(), occurredAt: start, data: { trialExpiresAt: active.expiresAt ?? null, onboardingStage: "payment_completed" } }); return active; },
  async extend(id: string, days: number) { const current = await get(id); if (current.status !== "active" || !current.expiresAt) throw new AppError("Only active trials can be extended", 409, "TRIAL_NOT_EXTENDABLE"); const updated = await trialRepository.extend(id, new Date(current.expiresAt.getTime() + days * 86_400_000), days); if (!updated) throw new AppError("Trial cannot be extended", 409, "TRIAL_NOT_EXTENDABLE"); return updated; },
  async cancel(id: string, reason: string) { await get(id); return trialRepository.cancel(id, reason); },
};
