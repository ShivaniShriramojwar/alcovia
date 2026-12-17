import { Types } from "mongoose";
import { MentorSessionModel, type MentorSessionStatus } from "./mentor-session.model.js";
export const mentorSessionRepository = {
  create: (input: { studentId: string; mentorUserId: string; scheduledStart: Date; scheduledEnd: Date }) => MentorSessionModel.create(input),
  findById: (id: string) => MentorSessionModel.findById(id).exec(),
  list: (filter: Record<string, unknown>, page: number, limit: number) => Promise.all([MentorSessionModel.find(filter).sort({ scheduledStart: -1 }).skip((page - 1) * limit).limit(limit).lean().exec(), MentorSessionModel.countDocuments(filter).exec()]),
  updateStatus: (id: string, status: MentorSessionStatus) => MentorSessionModel.findOneAndUpdate({ _id: new Types.ObjectId(id), status: { $nin: ["COMPLETED", "CANCELLED", "MISSED"] } }, { $set: { status, ...(status === "MISSED" ? { missedProcessed: true } : {}) } }, { returnDocument: "after" }).exec(),
  claimMissed: (id: string) => MentorSessionModel.findOneAndUpdate({ _id: new Types.ObjectId(id), status: "SCHEDULED", missedProcessed: false, scheduledEnd: { $lte: new Date() } }, { $set: { status: "MISSED", missedProcessed: true } }, { returnDocument: "after" }).exec(),
  due: () => MentorSessionModel.find({ status: "SCHEDULED", missedProcessed: false, scheduledEnd: { $lte: new Date() } }).select("_id").lean().exec(),
};
