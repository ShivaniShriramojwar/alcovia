import { Types } from "mongoose";
import { env } from "../../config/env.js";
import { nextAllowedReminderTime, notificationService } from "../notifications/notification.service.js";
import { ParentProfileModel } from "../parents/parent.model.js";
import { StudentGuardianModel } from "../parents/studentGuardian.model.js";
import { StudentProfileModel } from "../students/student.model.js";
import { DailyEngagementSummaryModel } from "./engagement.model.js";
import { DailyStudyLogReminderModel } from "./daily-study-log.model.js";

const offset = 330 * 60_000;
export const localDateKey = (at: Date) => new Date(at.getTime() + offset).toISOString().slice(0, 10);
export const cutoffAt = (key: string, hour: number) => new Date(Date.parse(`${key}T00:00:00.000Z`) + hour * 3_600_000 - offset);
const localStart = (key: string) => cutoffAt(key, 0);
export const dailyStudyLogService = {
  async complete(studentId: string, at: Date) { const key = localDateKey(at); await DailyStudyLogReminderModel.updateOne({ studentId: new Types.ObjectId(studentId), dateKey: key, completedAt: null }, { $set: { completedAt: new Date() } }); },
  async scan(now = new Date()) {
    const key = localDateKey(now), cutoff = cutoffAt(key, env.DAILY_STUDY_LOG_CUTOFF_HOUR);
    const students = now >= cutoff ? await StudentProfileModel.find({ onboardingStage: "active", createdAt: { $lt: cutoff } }).select("_id userId email phone").lean() : [];
    const duePrior = await DailyStudyLogReminderModel.find({ dateKey: { $lt: key }, completedAt: null, parentNotifiedAt: null, studentNotifiedAt: { $ne: null }, nextDueAt: { $lte: now } }).select("studentId dateKey").lean();
    const results = { student: 0, parent: 0, deferred: 0 };
    for (const student of students) {
      const studentId = student._id.toString();
      const completed = await DailyEngagementSummaryModel.exists({ studentId: student._id, dateKey: key, completedStudySessions: { $gt: 0 } });
      if (completed) { await this.complete(studentId, now); continue; }
      const state = await DailyStudyLogReminderModel.findOneAndUpdate({ studentId: student._id, dateKey: key }, { $setOnInsert: { studentId: student._id, dateKey: key, nextDueAt: nextAllowedReminderTime(cutoff) } }, { upsert: true, returnDocument: "after" });
      if (!state || state.completedAt || now < state.nextDueAt) { if (state && !state.completedAt) results.deferred++; continue; }
      if (!state.studentNotifiedAt) {
        const claimed = await DailyStudyLogReminderModel.findOneAndUpdate({ _id: state._id, studentNotifiedAt: null, completedAt: null }, { $set: { studentNotifiedAt: now, nextDueAt: nextAllowedReminderTime(new Date(now.getTime() + env.DAILY_STUDY_LOG_FOLLOWUP_HOURS * 3_600_000)) } });
        if (!claimed) continue;
        const recipient = { ...(student.userId ? { userId: student.userId.toString() } : {}), ...(student.email ? { email: student.email } : {}), ...(student.phone ? { phone: student.phone } : {}) };
        if (recipient.email || recipient.phone) { await notificationService.create({ studentId, eventType: "DAILY_STUDY_LOG_MISSING", title: "Daily study log reminder", message: `The study log for ${key} has not been submitted.`, idempotencyKey: `daily-study-log:${studentId}:${key}:student`, channel: recipient.email ? "EMAIL" : "SMS", recipient, templateKey: "daily_study_log_student", templateData: { dateKey: key } }); results.student++; }
        continue;
      }
      if (state.parentNotifiedAt) continue;
      const guardian = await StudentGuardianModel.findOne({ studentId: student._id }).sort({ isPrimary: -1, createdAt: 1 }).lean();
      const parent = guardian ? await ParentProfileModel.findById(guardian.parentId).lean() : null;
      if (!parent?.email && !parent?.phone) { await DailyStudyLogReminderModel.updateOne({ _id: state._id, parentNotifiedAt: null }, { $set: { nextDueAt: cutoffAt(key, 24) } }); continue; }
      const claimed = await DailyStudyLogReminderModel.findOneAndUpdate({ _id: state._id, parentNotifiedAt: null, completedAt: null }, { $set: { parentNotifiedAt: now } });
      if (!claimed) continue;
      await notificationService.create({ studentId, eventType: "DAILY_STUDY_LOG_PARENT_FOLLOWUP", title: "Daily study log follow-up", message: `The study log for ${key} is still missing.`, idempotencyKey: `daily-study-log:${studentId}:${key}:parent`, channel: parent.email ? "EMAIL" : "SMS", recipient: { ...(parent.userId ? { userId: parent.userId.toString() } : {}), ...(parent.email ? { email: parent.email } : {}), ...(parent.phone ? { phone: parent.phone } : {}) }, templateKey: "daily_study_log_parent", templateData: { dateKey: key } }); results.parent++;
    }
    for (const prior of duePrior) {
      const student = await StudentProfileModel.findOne({ _id: prior.studentId, onboardingStage: "active" }).lean();
      if (!student) continue;
      const completed = await DailyEngagementSummaryModel.exists({ studentId: prior.studentId, dateKey: prior.dateKey, completedStudySessions: { $gt: 0 } });
      if (completed) { await DailyStudyLogReminderModel.updateOne({ _id: prior._id }, { $set: { completedAt: now } }); continue; }
      if (nextAllowedReminderTime(now).getTime() > now.getTime()) continue;
      const guardian = await StudentGuardianModel.findOne({ studentId: prior.studentId }).sort({ isPrimary: -1, createdAt: 1 }).lean();
      const parent = guardian ? await ParentProfileModel.findById(guardian.parentId).lean() : null;
      if (!parent?.email && !parent?.phone) continue;
      const claimed = await DailyStudyLogReminderModel.findOneAndUpdate({ _id: prior._id, parentNotifiedAt: null, completedAt: null }, { $set: { parentNotifiedAt: now } });
      if (!claimed) continue;
      await notificationService.create({ studentId: prior.studentId.toString(), eventType: "DAILY_STUDY_LOG_PARENT_FOLLOWUP", title: "Daily study log follow-up", message: `The study log for ${prior.dateKey} is still missing.`, idempotencyKey: `daily-study-log:${prior.studentId}:${prior.dateKey}:parent`, channel: parent.email ? "EMAIL" : "SMS", recipient: { ...(parent.userId ? { userId: parent.userId.toString() } : {}), ...(parent.email ? { email: parent.email } : {}), ...(parent.phone ? { phone: parent.phone } : {}) }, templateKey: "daily_study_log_parent", templateData: { dateKey: prior.dateKey } }); results.parent++;
    }
    return results;
  },
};
