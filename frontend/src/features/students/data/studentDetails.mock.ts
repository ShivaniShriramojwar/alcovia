
import { studentsMock } from "./students.mock";
import type { StudentDetails } from "../types/student.types";

export const studentDetailsMock: Record<string, StudentDetails> = {

  STU001: {
    ...studentsMock.find((student) => student.id === "STU001")!,

    parent: {
      name: "Amit Sharma",
      email: "amit.sharma@example.com",
      phone: "9876543210",
    },

    currentStageSince: "2026-12-10T09:00:00.000Z",
    reminderCount: 0,
    automationStatus: "active",

    notificationHistory: [
      {
        id: "NOT001",
        studentId: "STU001",
        recipient: "Parent",
        message: "Parent onboarding link sent",
        channel: "WhatsApp",
        status: "delivered",
        attemptNumber: 1,
        createdAt: "2026-12-01T10:30:00.000Z",
      },
      {
        id: "NOT002",
        studentId: "STU001",
        recipient: "CRO",
        message: "Student completed onboarding",
        channel: "Email",
        status: "delivered",
        attemptNumber: 1,
        createdAt: "2026-12-10T09:00:00.000Z",
      },
    ],
  },

  STU002: {
    ...studentsMock.find((student) => student.id === "STU002")!,

    parent: {
      name: "Rajesh Joshi",
      email: "rajesh.joshi@example.com",
      phone: "9876543211",
    },

    currentStageSince: "2026-12-14T09:00:00.000Z",
    reminderCount: 2,
    automationStatus: "active",

    notificationHistory: [
      {
        id: "NOT003",
        studentId: "STU002",
        recipient: "Parent",
        message: "Parent onboarding link sent",
        channel: "WhatsApp",
        status: "delivered",
        attemptNumber: 1,
        createdAt: "2026-12-14T09:00:00.000Z",
      },
      {
        id: "NOT004",
        studentId: "STU002",
        recipient: "CRO",
        message: "Parent reminder delivery failed",
        channel: "Email",
        status: "failed",
        attemptNumber: 2,
        createdAt: "2026-12-14T17:00:00.000Z",
      },
    ],
  },
};
