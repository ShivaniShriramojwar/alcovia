export interface SimulationActivity { simulatedAt: string; event: string; result: string; originalDueAt: string | null; processingAt: string | null; reminderId: string | null; notificationId: string | null; }
export interface SimulationRun { _id: string; studentId: string; status: "ACTIVE" | "PAUSED" | "RESET"; initialAt: string; currentAt: string; processing: boolean; activity: SimulationActivity[]; }
export interface SimulationStatus { enabled: boolean; timezone: "Asia/Kolkata"; settings: { intervalHours: number; maxReminders: number; quietStartHour: number; quietEndHour: number }; run: SimulationRun | null; }
export interface SimulationResults { dueDiscovered: number; processed: number; deferred: number; skippedStage: number; skippedFormCompleted: number; duplicatesPrevented: number; escalationsTriggered: number; notificationsCreated: number; }
export interface AdvanceSimulationResponse extends SimulationStatus { previousAt: string; results: SimulationResults; }
