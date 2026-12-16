import type { Types } from "mongoose";

export const ONBOARDING_STAGES = ["payment_completed", "parent_form_pending", "app_activation_pending", "student_onboarding", "active"] as const;
export type OnboardingStage = (typeof ONBOARDING_STAGES)[number];

export interface CroAssignmentHistoryEntry {
  croId: Types.ObjectId;
  assignedAt: Date;
  endedAt: Date | null;
  assignedByUserId: Types.ObjectId;
}

export interface StudentRecord {
  _id: Types.ObjectId;
  userId: Types.ObjectId | null;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  onboardingStage: OnboardingStage | null;
  assignedCroId: Types.ObjectId | null;
  assignmentHistory: CroAssignmentHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}
