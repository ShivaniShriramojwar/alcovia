import type { LucideIcon } from "lucide-react";

export interface DashboardMetric {
  id: string;
  title: string;
  value: number;
  description: string;
  trend: string;
  icon: LucideIcon;
}

export interface PipelineStage {
  id: string;
  title: string;
  count: number;
  color: string;
}

export interface RecentNotification {
  id: string;
  studentName: string;
  message: string;
  channel: "SMS" | "Email" | "WhatsApp";
  status: "Sent" | "Failed" | "Pending";
  time: string;
}

export interface AttentionStudent {
  id: string;
  name: string;
  stage: string;
  reason: string;
  waitingTime: string;
}
