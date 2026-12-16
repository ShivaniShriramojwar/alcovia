import { studentsMock } from "@/features/students/data/students.mock";

import type { PipelineStudent } from "../types/pipeline.types";

// How many hours each student has been in their current stage
const hoursInCurrentStage = [
  2, 28, 32, 48, 6, 3, 28, 1, 32, 48, 4, 6, 28, 2, 32,
];

// Reminder count for each student
const reminderCounts = [0, 3, 4, 5, 0, 0, 3, 0, 4, 5, 0, 1, 3, 0, 4];

// Generate pipeline records from student records
export const pipelineStudentsMock: PipelineStudent[] = studentsMock.map(
  (student, index) => {
    const hoursAgo = hoursInCurrentStage[index];

    const currentStageSince = new Date(
      Date.now() - hoursAgo * 60 * 60 * 1000,
    ).toISOString();

    return {
      ...student,

      currentStageSince,

      reminderCount: reminderCounts[index],

      automationStatus: index === 3 ? "paused" : "active",
    };
  },
);
