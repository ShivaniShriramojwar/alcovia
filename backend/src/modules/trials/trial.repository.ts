import { TrialModel } from "./trial.model.js";
export const trialRepository = {
  create: (input: { studentId: string; parentName: string; parentEmail: string; parentPhone: string; assignedCroId: string; durationDays: number; userId: string }) => TrialModel.create({ ...input, grantedByUserId: input.userId, history: [{ status: "pending", at: new Date(), reason: "trial-created" }] }),
  findById: (id: string) => TrialModel.findById(id).exec(),
  list: () => TrialModel.find().sort({ createdAt: -1 }).exec(),
  studentHistory: (studentId: string) => TrialModel.find({ studentId }).sort({ createdAt: -1 }).exec(),
  setActive: (id: string, startsAt: Date, expiresAt: Date) => TrialModel.findOneAndUpdate({ _id: id, status: { $in: ["pending", "expired"] } }, { $set: { status: "active", startsAt, expiresAt }, $push: { history: { status: "active", at: startsAt, reason: "trial-activated" } } }, { returnDocument: "after" }).exec(),
  extend: (id: string, expiresAt: Date, days: number) => TrialModel.findOneAndUpdate({ _id: id, status: "active" }, { $set: { expiresAt }, $inc: { durationDays: days }, $push: { history: { status: "active", at: new Date(), reason: `trial-extended-${days}-days` } } }, { returnDocument: "after" }).exec(),
  cancel: (id: string, reason: string) => TrialModel.findOneAndUpdate({ _id: id, status: { $ne: "revoked" } }, { $set: { status: "revoked" }, $push: { history: { status: "revoked", at: new Date(), reason } } }, { returnDocument: "after" }).exec(),
  expireDue: () => TrialModel.updateMany({ status: "active", expiresAt: { $lte: new Date() } }, { $set: { status: "expired" }, $push: { history: { status: "expired", at: new Date(), reason: "trial-expired" } } }).exec(),
  markOnboarding: (id: string) => TrialModel.findByIdAndUpdate(id, { $set: { onboardingInitiatedAt: new Date() } }).exec(),
};
