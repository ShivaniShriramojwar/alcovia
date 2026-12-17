import type { ApiSuccess } from "@/features/auth/types/auth.types";
import { apiClient } from "@/lib/api/client";
import type { DashboardMetrics, EngagementActivity, EngagementPeriod, EngagementSummary, InactiveStudent, MentorSession, MentorSessionStatus, StudyLogInput } from "../types/engagement.types";
export const engagementApi = {
  async dashboard() { const r = await apiClient.get<ApiSuccess<DashboardMetrics>>("/engagement/dashboard"); return r.data.data; },
  async student(id: string, period: EngagementPeriod) { const r = await apiClient.get<ApiSuccess<EngagementSummary>>(`/engagement/students/${id}`, { params: { period } }); return r.data.data; },
  async activities(id: string, query: Record<string, string | number | undefined>) { const r = await apiClient.get<ApiSuccess<{ activities: EngagementActivity[]; pagination: { page: number; limit: number; total: number; pages: number } }>>(`/engagement/students/${id}/activities`, { params: query }); return r.data.data; },
  async studyLogs(id: string, query: Record<string, string | number | undefined>) { const r = await apiClient.get<ApiSuccess<{ activities: EngagementActivity[]; pagination: { page: number; limit: number; total: number; pages: number } }>>(`/engagement/students/${id}/study-logs`, { params: query }); return r.data.data; },
  async inactive() { const r = await apiClient.get<ApiSuccess<{ students: InactiveStudent[] }>>("/engagement/inactive-students"); return r.data.data.students; },
  async trends() { const r = await apiClient.get<ApiSuccess<{ trends: EngagementSummary["trend"] }>>("/engagement/trends"); return r.data.data.trends; },
  async createStudyLog(input: StudyLogInput) { const r = await apiClient.post<ApiSuccess<unknown>>("/engagement/study-logs", input); return r.data.data; },
  async mentorSessions(studentId: string) { const r = await apiClient.get<ApiSuccess<{ sessions: MentorSession[] }>>(`/mentor-sessions?studentId=${studentId}&page=1&limit=20`); return r.data.data.sessions; },
  async updateMentorSession(id: string, status: MentorSessionStatus) { const r = await apiClient.patch<ApiSuccess<{ session: MentorSession }>>(`/mentor-sessions/${id}`, { status }); return r.data.data.session; },
};
