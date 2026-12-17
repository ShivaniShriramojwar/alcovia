import { createHash, randomBytes } from "node:crypto";
import { AppError } from "../../shared/errors/AppError.js";
import { assertCanAccessStudent } from "../students/student.policy.js";
import type { AuthenticationContext } from "../auth/auth.types.js";
import type { OnboardingStage } from "../students/student.types.js";
import { onboardingRepository } from "./onboarding.repository.js";
import type { OnboardingSource } from "./onboarding.types.js";
import { domainEvents, type AutomationTriggerEvent } from "../../shared/events/domain-events.js";
import { notificationService, reminderService } from "../notifications/notification.service.js";
import { ROLES } from "../../shared/constants/roles.js";
import { croRepository } from "../cros/cro.repository.js";
import { studentRepository } from "../students/student.repository.js";
import { UserModel } from "../users/user.model.js";

const transitions: Readonly<Record<OnboardingStage, readonly OnboardingStage[]>> = {
  payment_completed: ["parent_form_pending"], parent_form_pending: ["app_activation_pending"], app_activation_pending: ["student_onboarding"], student_onboarding: ["active"], active: [],
};
const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
const stageEvent: Partial<Record<OnboardingStage, AutomationTriggerEvent>> = { parent_form_pending: "PARENT_FORM_PENDING", app_activation_pending: "APP_ACTIVATION_PENDING", student_onboarding: "STUDENT_ONBOARDING", active: "STUDENT_ACTIVATED" };
export const onboardingService = {
  async initiate(input: { studentId: string; sourceType: OnboardingSource; sourceId: string; idempotencyKey: string }) {
    const existing = await onboardingRepository.findByStudent(input.studentId);
    if (existing) return existing;
    const created = await onboardingRepository.create({ ...input, at: new Date() });
    await onboardingRepository.updateStudentStage(input.studentId, created.stage);
    const student = await studentRepository.findById(input.studentId);
    const cro = student?.assignedCroId ? await croRepository.findRawById(student.assignedCroId.toString()) : null;
    const croUser = cro?.isActive ? await UserModel.findOne({ _id: cro.userId, isActive: true }).select("email name").lean().exec() : null;
    if (croUser?.email) {
      await notificationService.create({
        studentId: input.studentId,
        eventType: "ONBOARDING_INITIATED",
        idempotencyKey: `ONBOARDING_INITIATED:${input.idempotencyKey}`,
        channel: "EMAIL",
        recipient: { userId: croUser._id.toString(), email: croUser.email },
        templateKey: "onboarding_initiated_cro",
        templateData: { sourceType: input.sourceType, sourceId: input.sourceId, stage: created.stage },
      });
    }
    return created;
  },
  async transition(id: string, to: OnboardingStage, userId: string | null, reason: string, manual = false) {
    const current = await onboardingRepository.findById(id);
    if (!current) throw new AppError("Onboarding record was not found", 404, "ONBOARDING_NOT_FOUND");
    if (current.stage === to) return current;
    if (!manual && !transitions[current.stage].includes(to)) throw new AppError(`Cannot move onboarding from ${current.stage} to ${to}`, 409, "INVALID_ONBOARDING_TRANSITION");
    const updated = await onboardingRepository.transition(id, current.stage, to, userId, reason, new Date());
    if (!updated) throw new AppError("Onboarding stage changed concurrently", 409, "ONBOARDING_CONFLICT");
    await onboardingRepository.updateStudentStage(updated.studentId.toString(), to);
    await reminderService.cancelStudent(updated.studentId.toString(), `onboarding-transition:${to}`);
    const eventType = stageEvent[to]; if (eventType) { domainEvents.publish({ id: `onboarding:${updated._id}:${to}`, type: eventType, studentId: updated.studentId.toString(), occurredAt: new Date(), data: { onboardingStage: to } }); await notificationService.createBusinessEvent({ studentId: updated.studentId.toString(), eventType, eventId: `onboarding:${updated._id}:${to}` }); }
    if (current.stage === "parent_form_pending" && to === "app_activation_pending") { domainEvents.publish({ id: `parent-form-completed:${updated._id}`, type: "PARENT_FORM_COMPLETED", studentId: updated.studentId.toString(), occurredAt: new Date(), data: { onboardingStage: to } }); await notificationService.createBusinessEvent({ studentId: updated.studentId.toString(), eventType: "PARENT_FORM_COMPLETED", eventId: `parent-form-completed:${updated._id}` }); }
    return updated;
  },
  async list(auth: AuthenticationContext, options: { stage?: OnboardingStage; page: number; limit: number }) {
    if (auth.role === ROLES.ADMIN) return onboardingRepository.list(options);
    if (auth.role === ROLES.CRO) {
      const cro = await croRepository.findByUserId(auth.userId);
      const students = cro ? await croRepository.assignedStudents(cro._id.toString()) : [];
      return onboardingRepository.list({ ...options, studentIds: students.map((student) => student._id) });
    }
    throw new AppError("You do not have permission to list onboarding records", 403, "FORBIDDEN");
  },
  async get(auth: AuthenticationContext, id: string) { const record = await onboardingRepository.findById(id); if (!record) throw new AppError("Onboarding record was not found", 404, "ONBOARDING_NOT_FOUND"); await assertCanAccessStudent(auth, record.studentId.toString()); return record; },
  async getByStudent(auth: AuthenticationContext, studentId: string) { await assertCanAccessStudent(auth, studentId); const record = await onboardingRepository.findByStudent(studentId); if (!record) throw new AppError("Onboarding record was not found", 404, "ONBOARDING_NOT_FOUND"); return record; },
  async createParentLink(studentId: string, userId: string, expiresInHours: number) {
    const onboarding = await onboardingRepository.findByStudent(studentId);
    if (!onboarding) throw new AppError("Onboarding has not been initiated", 409, "ONBOARDING_NOT_INITIATED");
    const token = randomBytes(32).toString("base64url");
    const link = await onboardingRepository.createLink(studentId, tokenHash(token), new Date(Date.now() + expiresInHours * 3_600_000), userId);
    if (onboarding.stage === "payment_completed") await this.transition(onboarding._id.toString(), "parent_form_pending", userId, "parent-link-created");
    return { token, expiresAt: link.expiresAt };
  },
  async validateParentLink(token: string) {
    const link = await onboardingRepository.findLink(tokenHash(token));
    if (!link || link.revokedAt || link.usedAt || link.expiresAt <= new Date()) throw new AppError("Parent onboarding link is invalid or expired", 410, "PARENT_LINK_INVALID");
    return { studentId: link.studentId.toString(), expiresAt: link.expiresAt };
  },
  async submitParentForm(token: string, input: { firstName: string; lastName: string; email: string; phone: string; relationship: string }) {
    const now = new Date(); const link = await onboardingRepository.findLink(tokenHash(token));
    if (!link) throw new AppError("Parent onboarding link is invalid or expired", 410, "PARENT_LINK_INVALID");
    const claimed = await onboardingRepository.consumeLink(link._id.toString(), now);
    if (!claimed) throw new AppError("Parent onboarding link is invalid, expired, or already used", 410, "PARENT_LINK_INVALID");
    const parent = await onboardingRepository.findParentByEmail(input.email) ?? await onboardingRepository.createParent(input);
    await onboardingRepository.createGuardian(link.studentId.toString(), parent._id.toString(), input.relationship);
    const onboarding = await onboardingRepository.findByStudent(link.studentId.toString());
    if (onboarding?.stage === "parent_form_pending") await this.transition(onboarding._id.toString(), "app_activation_pending", null, "parent-form-completed");
    return { parentId: parent._id.toString(), studentId: link.studentId.toString() };
  },
};
