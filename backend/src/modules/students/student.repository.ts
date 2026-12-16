import { Types, type QueryFilter } from "mongoose";

import { UserModel } from "../users/user.model.js";
import { StudentProfileModel } from "./student.model.js";
import type { OnboardingStage, StudentRecord } from "./student.types.js";

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const studentRepository = {
  create: (input: { userId?: string; firstName: string; lastName: string; email?: string; phone?: string; onboardingStage?: OnboardingStage }) => StudentProfileModel.create({
    ...(input.userId ? { userId: new Types.ObjectId(input.userId) } : {}),
    firstName: input.firstName, lastName: input.lastName, email: input.email ?? null, phone: input.phone ?? null,
    onboardingStage: input.onboardingStage ?? null,
  }),
  findById: (id: string) => StudentProfileModel.findById(id).exec(),
  findDetails: (id: string) => StudentProfileModel.findById(id).populate("userId", "name email role isActive").populate({ path: "assignedCroId", populate: { path: "userId", select: "name email" } }).exec(),
  findUserById: (id: string) => UserModel.findById(id).exec(),
  update: (id: string, changes: Record<string, unknown>) => StudentProfileModel.findByIdAndUpdate(id, { $set: changes }, { returnDocument: "after", runValidators: true }).exec(),
  list: async (options: { filter: QueryFilter<StudentRecord>; search?: string; stage?: OnboardingStage; page: number; limit: number; sort: 1 | -1 }) => {
    const filter: QueryFilter<StudentRecord> = { ...options.filter };
    if (options.stage) filter.onboardingStage = options.stage;
    if (options.search) {
      const expression = new RegExp(escapeRegExp(options.search), "i");
      filter.$or = [{ firstName: expression }, { lastName: expression }, { email: expression }];
    }
    const [items, total] = await Promise.all([
      StudentProfileModel.find(filter).sort({ createdAt: options.sort }).skip((options.page - 1) * options.limit).limit(options.limit).exec(),
      StudentProfileModel.countDocuments(filter).exec(),
    ]);
    return { items, total };
  },
  assignCro: async (studentId: string, croId: string, assignedByUserId: string) => {
    const now = new Date();
    await StudentProfileModel.updateOne(
      { _id: studentId },
      { $set: { "assignmentHistory.$[current].endedAt": now } },
      { arrayFilters: [{ "current.endedAt": null }] },
    ).exec();
    return StudentProfileModel.findByIdAndUpdate(studentId, {
      $set: { assignedCroId: new Types.ObjectId(croId) },
      $push: { assignmentHistory: { croId: new Types.ObjectId(croId), assignedAt: now, endedAt: null, assignedByUserId: new Types.ObjectId(assignedByUserId) } },
    }, { returnDocument: "after" }).exec();
  },
};
