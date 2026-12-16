import { pipelineStudentsMock } from "./pipeline.mock";

import type { AttentionItem } from "../types/pipeline.types";

// Find student using student ID
function getStudent(studentId: string) {
  const student = pipelineStudentsMock.find((item) => item.id === studentId);

  if (!student) {
    throw new Error(`Student ${studentId} not found`);
  }

  return student;
}

// Get students from our existing mock data
const priya = getStudent("STU004");
const amit = getStudent("STU003");
const sneha = getStudent("STU002");
const vikram = getStudent("STU009");

// Mock attention records
export const attentionMock: AttentionItem[] = [
  {
    id: "ATT001",
    studentId: priya.id,
    studentName: priya.name,
    issueType: "bounced_email",
    title: "Parent email bounced",
    description: "The parent onboarding email could not be delivered.",
    channel: "email",
    priority: "high",
    detectedAt: new Date().toISOString(),
  },

  {
    id: "ATT002",
    studentId: amit.id,
    studentName: amit.name,
    issueType: "failed_send",
    title: "Notification delivery failed",
    description: "The SMS notification delivery failed.",
    channel: "sms",
    priority: "high",
    detectedAt: new Date().toISOString(),
  },

  {
    id: "ATT003",
    studentId: sneha.id,
    studentName: sneha.name,
    issueType: "stuck_student",
    title: "Parent form pending",
    description: "Student is still waiting for parent form completion.",
    priority: "medium",
    detectedAt: sneha.currentStageSince,
  },

  {
    id: "ATT004",
    studentId: vikram.id,
    studentName: vikram.name,
    issueType: "invalid_number",
    title: "Invalid phone number",
    description: "The parent's phone number needs to be verified.",
    channel: "sms",
    priority: "high",
    detectedAt: new Date().toISOString(),
  },
];
