import { Users, ClipboardList, Smartphone, UserCheck } from "lucide-react";

import type {
  DashboardMetric,
  PipelineStage,
  RecentNotification,
  AttentionStudent,
} from "../types/dashboard.types";

export const dashboardMetrics: DashboardMetric[] = [
  {
    id: "total-students",
    title: "Total Students",
    value: 248,
    description: "Registered students",
    trend: "+12% this month",
    icon: Users,
  },
  {
    id: "pending-forms",
    title: "Pending Forms",
    value: 32,
    description: "Waiting for parents",
    trend: "Needs follow-up",
    icon: ClipboardList,
  },
  {
    id: "app-activation",
    title: "Awaiting Activation",
    value: 18,
    description: "App installation / first login",
    trend: "Follow-up required",
    icon: Smartphone,
  },
  {
    id: "active-students",
    title: "Active Students",
    value: 184,
    description: "Completed onboarding",
    trend: "+8% this month",
    icon: UserCheck,
  },
];

export const pipelineStages: PipelineStage[] = [
  {
    id: "paid",
    title: "Payment Completed",
    count: 248,
    color: "bg-blue-500",
  },
  {
    id: "parent-form",
    title: "Parent Form Pending",
    count: 32,
    color: "bg-amber-500",
  },
  {
    id: "app-activation",
    title: "App Activation",
    count: 18,
    color: "bg-violet-500",
  },
  {
    id: "student-onboarding",
    title: "Student Onboarding",
    count: 14,
    color: "bg-orange-500",
  },
  {
    id: "active",
    title: "Active",
    count: 184,
    color: "bg-emerald-500",
  },
];

export const recentNotifications: RecentNotification[] = [
  {
    id: "N001",
    studentName: "Rahul Sharma",
    message: "Parent onboarding link sent",
    channel: "WhatsApp",
    status: "Sent",
    time: "10:30 AM",
  },
  {
    id: "N002",
    studentName: "Priya Patel",
    message: "Parent reminder failed",
    channel: "Email",
    status: "Failed",
    time: "10:15 AM",
  },
  {
    id: "N003",
    studentName: "Amit Kumar",
    message: "App download link sent",
    channel: "SMS",
    status: "Sent",
    time: "09:45 AM",
  },
  {
    id: "N004",
    studentName: "Sneha Joshi",
    message: "Parent onboarding reminder",
    channel: "WhatsApp",
    status: "Pending",
    time: "09:30 AM",
  },
];

export const attentionStudents: AttentionStudent[] = [
  {
    id: "S001",
    name: "Priya Patel",
    stage: "Parent Form",
    reason: "Email delivery failed",
    waitingTime: "28 hours",
  },
  {
    id: "S002",
    name: "Rahul Sharma",
    stage: "App Activation",
    reason: "Student has not logged in",
    waitingTime: "32 hours",
  },
  {
    id: "S003",
    name: "Amit Kumar",
    stage: "Parent Form",
    reason: "Maximum reminders reached",
    waitingTime: "48 hours",
  },
];
