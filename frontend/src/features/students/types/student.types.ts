export const ONBOARDING_STAGES = ["payment_completed", "parent_form_pending", "app_activation_pending", "student_onboarding", "active"] as const;
export type OnboardingStage = (typeof ONBOARDING_STAGES)[number];

export interface UserReference { _id: string; name: string; email: string; role?: string; isActive?: boolean }
export interface CroProfile { _id: string; userId: string | UserReference; employeeCode: string; isActive: boolean; createdAt: string; updatedAt: string }
export interface CroAssignmentHistoryEntry { croId: string; assignedAt: string; endedAt: string | null; assignedByUserId: string }
export interface StudentRecord {
  _id: string; userId: string | UserReference | null; firstName: string; lastName: string;
  email: string | null; phone: string | null; onboardingStage: OnboardingStage | null;
  assignedCroId: string | CroProfile | null; assignmentHistory: CroAssignmentHistoryEntry[];
  createdAt: string; updatedAt: string;
}
export interface ParentRecord { _id: string; userId: string | null; firstName: string; lastName: string; email: string | null; phone: string | null; createdAt: string; updatedAt: string }
export interface StudentListQuery { search?: string; stage?: OnboardingStage; page?: number; limit?: number; sort?: "asc" | "desc" }
export interface Pagination { page: number; limit: number; total: number; pages: number }
export interface StudentListData { students: StudentRecord[]; pagination: Pagination }
export interface StudentInput { firstName: string; lastName: string; email?: string; phone?: string; onboardingStage?: OnboardingStage }
export type StudentUpdateInput = Partial<StudentInput>;

export const studentName = (student: Pick<StudentRecord, "firstName" | "lastName">) => `${student.firstName} ${student.lastName}`.trim();
export const croId = (cro: StudentRecord["assignedCroId"]): string | null => typeof cro === "string" ? cro : cro?._id ?? null;
export const croName = (cro: StudentRecord["assignedCroId"]): string => {
  if (!cro) return "Unassigned";
  if (typeof cro === "string") return cro;
  return typeof cro.userId === "string" ? cro.employeeCode : cro.userId.name;
};

// Presentation types retained for demo-only modules that have not yet been integrated.
export interface Student { id: string; name: string; email: string; phone: string; onboardingStage: OnboardingStage; assignedCRO: { id: string; name: string }; createdAt: string }
export interface StudentFilters { search: string; onboardingStage: OnboardingStage | "all"; assignedCRO: string }
export interface ParentDetails { name: string; email: string; phone: string }
export type NotificationChannel = "SMS" | "WhatsApp" | "Email";
export type NotificationStatus = "delivered" | "failed" | "pending";
export interface StudentNotification { id: string; studentId: string; recipient: "Parent" | "Student" | "CRO"; message: string; channel: NotificationChannel; status: NotificationStatus; attemptNumber: number; createdAt: string }
export type AutomationStatus = "active" | "paused";
export interface StudentDetails extends Student { parent: ParentDetails | null; currentStageSince: string; reminderCount: number; automationStatus: AutomationStatus; notificationHistory: StudentNotification[] }
