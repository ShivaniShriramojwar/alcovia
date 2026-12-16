import { Types } from "mongoose";

import { StudentProfileModel } from "../students/student.model.js";
import { ParentProfileModel } from "./parent.model.js";
import { StudentGuardianModel } from "./studentGuardian.model.js";

export const parentRepository = {
  list: async (options: { search?: string; page: number; limit: number }) => {
    const filter = options.search ? {
      $or: ["firstName", "lastName", "email", "phone"].map((field) => ({ [field]: { $regex: options.search, $options: "i" } })),
    } : {};
    const [parents, total] = await Promise.all([
      ParentProfileModel.find(filter).sort({ createdAt: -1 }).skip((options.page - 1) * options.limit).limit(options.limit).exec(),
      ParentProfileModel.countDocuments(filter).exec(),
    ]);
    return { parents, pagination: { page: options.page, limit: options.limit, total, pages: Math.ceil(total / options.limit) } };
  },
  create: (input: { userId?: string; firstName: string; lastName: string; email?: string; phone?: string }) =>
    ParentProfileModel.create({
      ...(input.userId ? { userId: new Types.ObjectId(input.userId) } : {}),
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email ?? null,
      phone: input.phone ?? null,
    }),
  findById: (id: string) => ParentProfileModel.findById(id).exec(),
  findByUserId: (userId: string) => ParentProfileModel.findOne({ userId: new Types.ObjectId(userId) }).exec(),
  findByEmail: (email: string) => ParentProfileModel.findOne({ email: email.toLowerCase() }).exec(),
  update: (id: string, changes: Record<string, unknown>) =>
    ParentProfileModel.findByIdAndUpdate(id, { $set: changes }, { returnDocument: "after", runValidators: true }).exec(),
  getChildren: async (parentId: string) => {
    const links = await StudentGuardianModel.find({ parentId: new Types.ObjectId(parentId) }).lean().exec();
    return StudentProfileModel.find({ _id: { $in: links.map((link) => link.studentId) } }).sort({ createdAt: -1 }).exec();
  },
  findGuardian: (parentId: string, studentId: string) =>
    StudentGuardianModel.findOne({ parentId: new Types.ObjectId(parentId), studentId: new Types.ObjectId(studentId) }).exec(),
  createGuardian: (parentId: string, studentId: string, relationship: string, isPrimary: boolean) =>
    StudentGuardianModel.create({ parentId, studentId, relationship, isPrimary }),
  removeGuardian: (parentId: string, studentId: string) =>
    StudentGuardianModel.findOneAndDelete({ parentId: new Types.ObjectId(parentId), studentId: new Types.ObjectId(studentId) }).exec(),
  getParentsForStudent: async (studentId: string) => {
    const links = await StudentGuardianModel.find({ studentId: new Types.ObjectId(studentId) }).lean().exec();
    return ParentProfileModel.find({ _id: { $in: links.map((link) => link.parentId) } }).exec();
  },
  getStudentIdsForParent: async (parentId: string) => {
    const links = await StudentGuardianModel.find({ parentId: new Types.ObjectId(parentId) }).select("studentId").lean().exec();
    return links.map((link) => link.studentId);
  },
};
