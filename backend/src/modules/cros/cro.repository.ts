import { Types } from "mongoose";

import { StudentProfileModel } from "../students/student.model.js";
import { UserModel } from "../users/user.model.js";
import { CroProfileModel } from "./cro.model.js";

export const croRepository = {
  createProfile: (userId: string, employeeCode: string) => CroProfileModel.create({ userId, employeeCode }),
  findById: (id: string) => CroProfileModel.findById(id).populate("userId", "name email role isActive").exec(),
  findRawById: (id: string) => CroProfileModel.findById(id).exec(),
  findByUserId: (userId: string) => CroProfileModel.findOne({ userId: new Types.ObjectId(userId) }).exec(),
  list: () => CroProfileModel.find().populate("userId", "name email role isActive").sort({ createdAt: -1 }).exec(),
  update: (id: string, changes: Record<string, unknown>) => CroProfileModel.findByIdAndUpdate(id, { $set: changes }, { returnDocument: "after", runValidators: true }).exec(),
  setActive: async (id: string, active: boolean) => {
    const profile = await CroProfileModel.findByIdAndUpdate(id, { $set: { isActive: active } }, { returnDocument: "after" }).exec();
    if (profile) await UserModel.findByIdAndUpdate(profile.userId, { $set: { isActive: active } }).exec();
    return profile;
  },
  assignedStudents: (croId: string) => StudentProfileModel.find({ assignedCroId: new Types.ObjectId(croId) }).sort({ createdAt: -1 }).exec(),
  workload: () => StudentProfileModel.aggregate<{ _id: Types.ObjectId; studentCount: number }>([
    { $match: { assignedCroId: { $ne: null } } },
    { $group: { _id: "$assignedCroId", studentCount: { $sum: 1 } } },
    { $sort: { studentCount: -1 } },
  ]).exec(),
  deleteUser: (userId: string) => UserModel.findByIdAndDelete(userId).exec(),
};
