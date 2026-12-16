import type { Types } from "mongoose";
import type { OnboardingStage } from "../students/student.types.js";

export type OnboardingSource = "payment" | "trial";
export interface StageHistoryEntry { from: OnboardingStage | null; to: OnboardingStage; changedAt: Date; changedByUserId: Types.ObjectId | null; reason: string; }
export interface OnboardingRecord { _id: Types.ObjectId; studentId: Types.ObjectId; sourceType: OnboardingSource; sourceId: Types.ObjectId; idempotencyKey: string; stage: OnboardingStage; stageHistory: StageHistoryEntry[]; startedAt: Date; completedAt: Date | null; createdAt: Date; updatedAt: Date; }
