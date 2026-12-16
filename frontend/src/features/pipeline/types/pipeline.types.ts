import type { Student } from "@/features/students/types/student.types";

export type AutomationStatus = "active" | "paused";

export interface PipelineStudent extends Student {
  currentStageSince: string;
  reminderCount: number;
  automationStatus: AutomationStatus;
}

export type AttentionIssueType =
  | "failed_send"
  | "stuck_student"
  | "bounced_email"
  | "invalid_number";

export type AttentionPriority = "high" | "medium";

export interface AttentionItem {
  id: string;
  studentId: string;
  studentName: string;

  issueType: AttentionIssueType;
  title: string;
  description: string;

  channel?: "sms" | "whatsapp" | "email";

  priority: AttentionPriority;

  detectedAt: string;
}
