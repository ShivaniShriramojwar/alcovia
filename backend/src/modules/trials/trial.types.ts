import type { Types } from "mongoose";
export const TRIAL_STATUSES = ["pending", "active", "expired", "revoked"] as const;
export type TrialStatus = (typeof TRIAL_STATUSES)[number];
export interface TrialRecord { _id: Types.ObjectId; studentId: Types.ObjectId; parentName: string; parentEmail: string; parentPhone: string; assignedCroId: Types.ObjectId; durationDays: number; startsAt: Date | null; expiresAt: Date | null; status: TrialStatus; grantedByUserId: Types.ObjectId; history: { status: TrialStatus; at: Date; reason: string }[]; onboardingInitiatedAt: Date | null; createdAt: Date; updatedAt: Date; }
