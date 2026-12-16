/* eslint-disable react-refresh/only-export-components -- provider and hook are one store API. */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type DemoNotificationChannel = "whatsapp" | "sms" | "email";
interface DemoNotification { id: string; channel: DemoNotificationChannel; status: "queued" | "sent" | "delivered" | "failed"; attemptNumber: number; createdAt: string; deliveredAt?: string; failureReason?: string; retryOfId?: string }
const notificationsMock: DemoNotification[] = [];

export interface AutomationSettings {
  enabled: boolean;
  reminderIntervalHours: number;
  quietStartHour: number;
  quietEndHour: number;
  maxReminders: number;
  escalationAction: "notify_cro" | "pause_and_notify";
  channelPriority: DemoNotificationChannel[];
  fallbackEnabled: boolean;
  templates: { reminder: string; escalation: string };
}

export interface DemoQuestion {
  id: string;
  text: string;
  type: "yes_no" | "single_choice" | "text";
  options: string[];
  enabled: boolean;
  order: number;
  condition?: { questionId: string; answer: string };
}

export interface EngagementRecord {
  studentId: string;
  studentName: string;
  studyLog: "complete" | "missing";
  mentorSession: "upcoming" | "missed" | "none";
  lastActiveAt: string;
  status: "healthy" | "watch" | "at_risk";
  parentNotified: boolean;
  croNotified: boolean;
}

interface PersistedDemoState {
  settings: AutomationSettings;
  simulatedNow: string;
  notifications: DemoNotification[];
  questions: DemoQuestion[];
  engagements: EngagementRecord[];
}

interface DemoStore extends PersistedDemoState {
  updateSettings: (settings: AutomationSettings) => void;
  advanceHours: (hours: number) => string;
  retryNotification: (notificationId: string, useFallback?: boolean) => void;
  addQuestion: (question: Omit<DemoQuestion, "id">) => void;
  updateQuestion: (question: DemoQuestion) => void;
  deleteQuestion: (questionId: string) => void;
  resetDemo: () => void;
}

const STORAGE_KEY = "alcovia-demo-state-v1";

const defaultSettings: AutomationSettings = {
  enabled: true,
  reminderIntervalHours: 4,
  quietStartHour: 20,
  quietEndHour: 8,
  maxReminders: 3,
  escalationAction: "notify_cro",
  channelPriority: ["whatsapp", "sms", "email"],
  fallbackEnabled: true,
  templates: {
    reminder: "Hi {{name}}, please complete the next onboarding step.",
    escalation: "{{name}} reached the reminder limit and needs CRO follow-up.",
  },
};

const defaultQuestions: DemoQuestion[] = [
  { id: "Q1", text: "Are you preparing for a competitive exam?", type: "yes_no", options: ["Yes", "No"], enabled: true, order: 1 },
  { id: "Q2", text: "Which competitive exam are you preparing for?", type: "single_choice", options: ["JEE", "NEET", "UPSC", "Other"], enabled: true, order: 2, condition: { questionId: "Q1", answer: "Yes" } },
  { id: "Q3", text: "How many hours do you study each day?", type: "single_choice", options: ["Less than 1", "1–2", "2–4", "More than 4"], enabled: true, order: 3 },
  { id: "Q4", text: "What is your biggest learning challenge?", type: "text", options: [], enabled: true, order: 4 },
];

const defaultEngagements: EngagementRecord[] = [
  { studentId: "STU001", studentName: "Rahul Sharma", studyLog: "complete", mentorSession: "upcoming", lastActiveAt: "2026-12-15T05:30:00.000Z", status: "healthy", parentNotified: false, croNotified: false },
  { studentId: "STU002", studentName: "Sneha Joshi", studyLog: "missing", mentorSession: "none", lastActiveAt: "2026-12-13T04:30:00.000Z", status: "watch", parentNotified: true, croNotified: false },
  { studentId: "STU003", studentName: "Amit Kumar", studyLog: "missing", mentorSession: "missed", lastActiveAt: "2026-12-10T06:00:00.000Z", status: "at_risk", parentNotified: true, croNotified: true },
  { studentId: "STU004", studentName: "Priya Patel", studyLog: "complete", mentorSession: "upcoming", lastActiveAt: "2026-12-15T07:00:00.000Z", status: "healthy", parentNotified: false, croNotified: false },
];

function createInitialState(): PersistedDemoState {
  const fallback: PersistedDemoState = {
    settings: defaultSettings,
    simulatedNow: "2026-12-15T16:30:00.000Z",
    notifications: notificationsMock,
    questions: defaultQuestions,
    engagements: defaultEngagements,
  };
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? { ...fallback, ...JSON.parse(saved) as PersistedDemoState } : fallback;
  } catch {
    return fallback;
  }
}

function fallbackChannel(channel: DemoNotificationChannel): DemoNotificationChannel {
  return channel === "whatsapp" ? "sms" : channel === "sms" ? "email" : "whatsapp";
}

const DemoContext = createContext<DemoStore | null>(null);

export function DemoStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedDemoState>(createInitialState);

  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(state)), [state]);

  const value = useMemo<DemoStore>(() => ({
    ...state,
    updateSettings: (settings) => setState((previous) => ({ ...previous, settings })),
    advanceHours: (hours) => {
      const next = new Date(new Date(state.simulatedNow).getTime() + hours * 3_600_000).toISOString();
      setState((previous) => ({ ...previous, simulatedNow: next }));
      return next;
    },
    retryNotification: (notificationId, useFallback = false) => setState((previous) => {
      const original = previous.notifications.find((item) => item.id === notificationId);
      if (!original) return previous;
      const retry: DemoNotification = {
        ...original,
        id: `NOT-${Date.now()}`,
        channel: useFallback ? fallbackChannel(original.channel) : original.channel,
        status: "queued",
        attemptNumber: original.attemptNumber + 1,
        createdAt: previous.simulatedNow,
        deliveredAt: undefined,
        failureReason: undefined,
        retryOfId: original.id,
      };
      return { ...previous, notifications: [retry, ...previous.notifications] };
    }),
    addQuestion: (question) => setState((previous) => ({ ...previous, questions: [...previous.questions, { ...question, id: `Q${Date.now()}` }] })),
    updateQuestion: (question) => setState((previous) => ({ ...previous, questions: previous.questions.map((item) => item.id === question.id ? question : item) })),
    deleteQuestion: (questionId) => setState((previous) => ({ ...previous, questions: previous.questions.filter((item) => item.id !== questionId) })),
    resetDemo: () => setState({ settings: defaultSettings, simulatedNow: "2026-12-15T16:30:00.000Z", notifications: notificationsMock, questions: defaultQuestions, engagements: defaultEngagements }),
  }), [state]);

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemoStore(): DemoStore {
  const value = useContext(DemoContext);
  if (!value) throw new Error("useDemoStore must be used inside DemoStoreProvider");
  return value;
}
