import { Types } from "mongoose";
import { env } from "../../config/env.js";
import { AppError } from "../../shared/errors/AppError.js";
import { NotificationModel, ReminderScheduleModel } from "../notifications/notification.model.js";
import { dispatchNotificationOutbox, nextAllowedReminderTime, notificationService, reminderDecision } from "../notifications/notification.service.js";
import { onboardingRepository } from "../onboarding/onboarding.repository.js";
import { StudentProfileModel } from "../students/student.model.js";
import { croRepository } from "../cros/cro.repository.js";
import { UserModel } from "../users/user.model.js";
import { SimulationRunModel, type SimulationActivity, type SimulationRunRecord } from "./simulation.model.js";

const enabled = () => { if (!env.SIMULATION_ENABLED) throw new AppError("Simulation is disabled by configuration", 409, "SIMULATION_DISABLED"); };
const active = async () => SimulationRunModel.findOne({ status: { $in: ["ACTIVE", "PAUSED"] } }).sort({ createdAt: -1 }).exec();
const publicRun = (run: SimulationRunRecord | null) => ({
  enabled: env.SIMULATION_ENABLED,
  timezone: "Asia/Kolkata",
  settings: { intervalHours: env.REMINDER_INTERVAL_HOURS, maxReminders: env.REMINDER_MAX_COUNT, quietStartHour: env.REMINDER_QUIET_START_HOUR, quietEndHour: env.REMINDER_QUIET_END_HOUR },
  run,
});
export interface AdvanceResults { dueDiscovered: number; processed: number; deferred: number; skippedStage: number; skippedFormCompleted: number; duplicatesPrevented: number; escalationsTriggered: number; notificationsCreated: number; }
const emptyResults = (): AdvanceResults => ({ dueDiscovered: 0, processed: 0, deferred: 0, skippedStage: 0, skippedFormCompleted: 0, duplicatesPrevented: 0, escalationsTriggered: 0, notificationsCreated: 0 });
const event = (run: SimulationRunRecord, input: Omit<SimulationActivity, "simulatedAt"> & { simulatedAt?: Date }) => run.activity.push({ simulatedAt: input.simulatedAt ?? run.currentAt, event: input.event, result: input.result, originalDueAt: input.originalDueAt, processingAt: input.processingAt, reminderId: input.reminderId, notificationId: input.notificationId });

export const simulationService = {
  async status() { return publicRun(await active()); },
  async history() { const run = await active(); return { activity: run?.activity ?? [] }; },
  async start(userId: string, studentId: string, at: Date) {
    enabled();
    const existing = await active(); if (existing) throw new AppError("Reset the current simulation before starting another", 409, "SIMULATION_ALREADY_ACTIVE");
    const source = await ReminderScheduleModel.find({ studentId: new Types.ObjectId(studentId), status: "SCHEDULED" }).exec();
    if (!source.length) throw new AppError("The selected student has no scheduled reminders", 409, "NO_SCHEDULED_REMINDERS");
    const reminders = source.map((item) => ({ sourceReminderId: item._id, studentId: item.studentId, onboardingId: item.onboardingId, stage: item.stage, status: "SCHEDULED" as const, reminderCount: item.reminderCount, maxReminders: item.maxReminders, intervalHours: item.intervalHours, nextRunAt: new Date(at.getTime() + item.intervalHours * 3_600_000), escalationTriggered: false }));
    const run = await SimulationRunModel.create({ studentId, createdBy: userId, initialAt: at, currentAt: at, reminders, activity: [{ simulatedAt: at, event: "SIMULATION_STARTED", result: `${reminders.length} scheduled reminder(s) copied into the isolated run`, originalDueAt: null, processingAt: null, reminderId: null, notificationId: null }] });
    return publicRun(run);
  },
  async pause() { enabled(); const run = await SimulationRunModel.findOneAndUpdate({ status: "ACTIVE", processing: false }, { $set: { status: "PAUSED" }, $push: { activity: { simulatedAt: new Date(), event: "SIMULATION_PAUSED", result: "Paused", originalDueAt: null, processingAt: null, reminderId: null, notificationId: null } } }, { returnDocument: "after" }).exec(); if (!run) throw new AppError("No active simulation can be paused", 409, "SIMULATION_NOT_ACTIVE"); return publicRun(run); },
  async resume() { enabled(); const run = await SimulationRunModel.findOneAndUpdate({ status: "PAUSED", processing: false }, { $set: { status: "ACTIVE" }, $push: { activity: { simulatedAt: new Date(), event: "SIMULATION_RESUMED", result: "Active", originalDueAt: null, processingAt: null, reminderId: null, notificationId: null } } }, { returnDocument: "after" }).exec(); if (!run) throw new AppError("No paused simulation can be resumed", 409, "SIMULATION_NOT_PAUSED"); return publicRun(run); },
  async reset() { enabled(); const run = await active(); if (!run) return publicRun(null); run.status = "RESET"; run.processing = false; event(run, { event: "SIMULATION_RESET", result: "Run closed; real reminder schedules were unchanged", originalDueAt: null, processingAt: null, reminderId: null, notificationId: null }); await run.save(); return publicRun(null); },
  async advance(hours: number) {
    enabled();
    const run = await SimulationRunModel.findOneAndUpdate({ status: "ACTIVE", processing: false }, { $set: { processing: true } }, { returnDocument: "after" }).exec();
    if (!run) throw new AppError("Simulation is paused, missing, or already processing", 409, "SIMULATION_NOT_AVAILABLE");
    const previous = run.currentAt; const target = new Date(previous.getTime() + hours * 3_600_000); const results = emptyResults();
    try {
      const due = run.reminders.filter((item) => item.status === "SCHEDULED" && item.nextRunAt <= target).sort((a, b) => a.nextRunAt.getTime() - b.nextRunAt.getTime());
      for (const reminder of due) {
        results.dueDiscovered += 1;
        const originalDueAt = reminder.nextRunAt;
        const onboarding = await onboardingRepository.findById(reminder.onboardingId.toString());
        const decision = reminderDecision(onboarding?.stage ?? null, reminder.stage, originalDueAt, target);
        if (decision.kind === "CANCEL") {
          reminder.status = "CANCELLED";
          if (decision.reason === "parent-form-completed") results.skippedFormCompleted += 1; else results.skippedStage += 1;
          event(run, { simulatedAt: target, event: "REMINDER_SKIPPED", result: decision.reason ?? "stage-changed", originalDueAt, processingAt: target, reminderId: reminder.sourceReminderId, notificationId: null });
          continue;
        }
        if (decision.kind === "DEFER" && decision.at) {
          reminder.nextRunAt = decision.at; results.deferred += 1;
          event(run, { simulatedAt: originalDueAt, event: "REMINDER_DUE", result: `Deferred by quiet hours until ${decision.at.toISOString()}`, originalDueAt, processingAt: decision.at, reminderId: reminder.sourceReminderId, notificationId: null });
          continue;
        }
        const number = reminder.reminderCount + 1;
        const eventId = `simulation:${run._id}:${reminder.sourceReminderId}:${number}`;
        const existed = await NotificationModel.exists({ idempotencyKey: `ONBOARDING_REMINDER:${eventId}` });
        const notification = await notificationService.createBusinessEvent({ studentId: reminder.studentId.toString(), eventType: "ONBOARDING_REMINDER", eventId, simulationRunId: run._id.toString(), templateData: { stage: reminder.stage, simulation: "true", simulationRunId: run._id.toString(), originalDueAt: originalDueAt.toISOString(), processedAt: target.toISOString() } });
        if (existed) results.duplicatesPrevented += 1; else { results.notificationsCreated += 1; await dispatchNotificationOutbox(); }
        reminder.reminderCount = number; results.processed += 1;
        event(run, { simulatedAt: target, event: "REMINDER_PROCESSED", result: existed ? "Duplicate prevented" : "Mock-provider notification created", originalDueAt, processingAt: target, reminderId: reminder.sourceReminderId, notificationId: notification._id });
        if (number >= reminder.maxReminders) {
          reminder.status = "COMPLETED";
          if (!reminder.escalationTriggered) {
            reminder.escalationTriggered = true;
            const student = await StudentProfileModel.findById(reminder.studentId).lean().exec();
            const cro = student?.assignedCroId ? await croRepository.findRawById(student.assignedCroId.toString()) : null;
            const croUser = cro ? await UserModel.findOne({ _id: cro.userId, isActive: true }).select("email name").lean().exec() : null;
            const escalationKey = `SIMULATION_ESCALATION:${run._id}:${reminder.sourceReminderId}`;
            const escalationExists = await NotificationModel.exists({ idempotencyKey: escalationKey });
            if (croUser?.email && !escalationExists) {
              const escalation = await notificationService.create({
                studentId: reminder.studentId.toString(),
                eventType: "CRO_ESCALATION",
                title: "Reminder escalation required",
                message: `Maximum parent-form reminders reached for student ${student?.firstName ?? ""} ${student?.lastName ?? ""}. Please follow up with the student.`,
                idempotencyKey: escalationKey,
                simulationRunId: run._id.toString(),
                channel: "EMAIL",
                recipient: { userId: croUser._id.toString(), email: croUser.email },
                templateKey: "cro_escalation",
                templateData: { studentId: reminder.studentId.toString(), onboardingId: reminder.onboardingId.toString(), stage: reminder.stage, reason: "maximum-reminders-reached", simulationRunId: run._id.toString() },
              });
              await dispatchNotificationOutbox();
              results.notificationsCreated += 1;
              results.escalationsTriggered += 1;
              event(run, { simulatedAt: target, event: "REMINDER_MAX_REACHED", result: `CRO escalation notification created for ${croUser.name ?? "assigned CRO"}`, originalDueAt, processingAt: target, reminderId: reminder.sourceReminderId, notificationId: escalation._id });
            } else {
              if (escalationExists) results.duplicatesPrevented += 1;
              event(run, { simulatedAt: target, event: "REMINDER_MAX_REACHED", result: croUser?.email ? "CRO escalation already exists; duplicate prevented" : "No active assigned CRO; escalation notification not created", originalDueAt, processingAt: target, reminderId: reminder.sourceReminderId, notificationId: null });
            }
          }
        } else reminder.nextRunAt = nextAllowedReminderTime(new Date(target.getTime() + reminder.intervalHours * 3_600_000));
      }
      run.currentAt = target; run.processing = false;
      event(run, { simulatedAt: target, event: "TIME_ADVANCED", result: `Advanced ${hours} hour(s): ${results.processed} processed, ${results.deferred} deferred`, originalDueAt: null, processingAt: target, reminderId: null, notificationId: null });
      await run.save();
      return { ...publicRun(run), previousAt: previous, results };
    } catch (error) { run.processing = false; await run.save(); throw error; }
  },
};
