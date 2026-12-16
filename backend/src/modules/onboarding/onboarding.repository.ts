import { Types } from "mongoose";
import { ParentProfileModel } from "../parents/parent.model.js";
import { StudentGuardianModel } from "../parents/studentGuardian.model.js";
import { StudentProfileModel } from "../students/student.model.js";
import { OnboardingModel, ParentOnboardingLinkModel } from "./onboarding.model.js";
import type { OnboardingSource } from "./onboarding.types.js";
import { ONBOARDING_STAGES, type OnboardingStage } from "../students/student.types.js";

export const onboardingRepository = {
  findByStudent: (studentId: string) => OnboardingModel.findOne({ studentId: new Types.ObjectId(studentId) }).exec(),
  findById: (id: string) => OnboardingModel.findById(id).exec(),
  list: async (options: { studentIds?: Types.ObjectId[]; stage?: OnboardingStage; page: number; limit: number }) => {
    const filter: Record<string, unknown> = {};
    if (options.studentIds) filter.studentId = { $in: options.studentIds };
    if (options.stage) filter.stage = options.stage;
    const scopeFilter: Record<string, unknown> = {};
    if (options.studentIds) scopeFilter.studentId = { $in: options.studentIds };
    const [onboarding, total] = await Promise.all([
      OnboardingModel.find(filter).sort({ createdAt: -1 }).skip((options.page - 1) * options.limit).limit(options.limit).exec(),
      OnboardingModel.countDocuments(filter).exec(),
    ]);
    const stageCounts = await Promise.all(ONBOARDING_STAGES.map((stage) => OnboardingModel.countDocuments({ ...scopeFilter, stage }).exec()));
    return { onboarding, pagination: { page: options.page, limit: options.limit, total, pages: Math.ceil(total / options.limit) }, summary: { payment_completed: stageCounts[0], parent_form_pending: stageCounts[1], app_activation_pending: stageCounts[2], student_onboarding: stageCounts[3], active: stageCounts[4] } };
  },
  create: (input: { studentId: string; sourceType: OnboardingSource; sourceId: string; idempotencyKey: string; at: Date }) => OnboardingModel.create({ studentId: input.studentId, sourceType: input.sourceType, sourceId: input.sourceId, idempotencyKey: input.idempotencyKey, stage: "payment_completed", startedAt: input.at, stageHistory: [{ from: null, to: "payment_completed", changedAt: input.at, changedByUserId: null, reason: `${input.sourceType}-verified` }] }),
  transition: (id: string, from: OnboardingStage, to: OnboardingStage, userId: string | null, reason: string, at: Date) => OnboardingModel.findOneAndUpdate({ _id: new Types.ObjectId(id), stage: from }, { $set: { stage: to, ...(to === "active" ? { completedAt: at } : {}) }, $push: { stageHistory: { from, to, changedAt: at, changedByUserId: userId ? new Types.ObjectId(userId) : null, reason } } }, { returnDocument: "after" }).exec(),
  updateStudentStage: (studentId: string, stage: OnboardingStage) => StudentProfileModel.findByIdAndUpdate(studentId, { $set: { onboardingStage: stage } }).exec(),
  createLink: (studentId: string, tokenHash: string, expiresAt: Date, userId: string) => ParentOnboardingLinkModel.create({ studentId, tokenHash, expiresAt, createdByUserId: userId }),
  findLink: (tokenHash: string) => ParentOnboardingLinkModel.findOne({ tokenHash }).select("+tokenHash").exec(),
  consumeLink: (id: string, at: Date) => ParentOnboardingLinkModel.findOneAndUpdate({ _id: id, usedAt: null, revokedAt: null, expiresAt: { $gt: at } }, { $set: { usedAt: at } }, { returnDocument: "after" }).exec(),
  revokeLink: (id: string, at: Date) => ParentOnboardingLinkModel.findByIdAndUpdate(id, { $set: { revokedAt: at } }, { returnDocument: "after" }).exec(),
  findParentByEmail: (email: string) => ParentProfileModel.findOne({ email: email.toLowerCase() }).exec(),
  createParent: (input: { firstName: string; lastName: string; email: string; phone: string }) => ParentProfileModel.create(input),
  createGuardian: (studentId: string, parentId: string, relationship: string) => StudentGuardianModel.findOneAndUpdate({ studentId: new Types.ObjectId(studentId), parentId: new Types.ObjectId(parentId) }, { $setOnInsert: { relationship, isPrimary: false } }, { upsert: true, returnDocument: "after" }).exec(),
};
