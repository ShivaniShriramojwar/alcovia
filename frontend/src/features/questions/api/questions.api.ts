import type { ApiSuccess } from "@/features/auth/types/auth.types";
import { apiClient } from "@/lib/api/client";
import type { CurrentQuestion, FlowInput, Question, QuestionFlow, QuestionInput, QuestionResponse, QuestionSession } from "../types/question.types";
export const questionsApi = {
  async flows(query: Record<string, string | number | undefined>) { const r = await apiClient.get<ApiSuccess<{ items: QuestionFlow[]; total: number }>>("/questions/flows", { params: query }); return r.data.data; },
  async list(query: Record<string, string | number | undefined>) { const r = await apiClient.get<ApiSuccess<{ items: Question[]; total: number }>>("/questions", { params: query }); return r.data.data; },
  async get(id: string) { const r = await apiClient.get<ApiSuccess<{ question: Question }>>(`/questions/${id}`); return r.data.data.question; },
  async create(input: QuestionInput) { const r = await apiClient.post<ApiSuccess<{ question: Question }>>("/questions", input); return r.data.data.question; },
  async update(id: string, input: Partial<QuestionInput>) { const r = await apiClient.patch<ApiSuccess<{ question: Question }>>(`/questions/${id}`, input); return r.data.data.question; },
  async archive(id: string) { const r = await apiClient.delete<ApiSuccess<{ question: Question }>>(`/questions/${id}`); return r.data.data.question; },
  async flow(id: string) { const r = await apiClient.get<ApiSuccess<{ flow: QuestionFlow }>>(`/questions/flows/${id}`); return r.data.data.flow; },
  async createFlow(input: FlowInput) { const r = await apiClient.post<ApiSuccess<{ flow: QuestionFlow }>>("/questions/flows", input); return r.data.data.flow; },
  async updateFlow(id: string, input: Partial<FlowInput>) { const r = await apiClient.patch<ApiSuccess<{ flow: QuestionFlow }>>(`/questions/flows/${id}`, input); return r.data.data.flow; },
  async publishFlow(id: string) { const r = await apiClient.post<ApiSuccess<{ flow: QuestionFlow }>>(`/questions/flows/${id}/publish`); return r.data.data.flow; },
  async stats(id: string) { const r = await apiClient.get<ApiSuccess<Record<string, unknown>>>(`/questions/flows/${id}/stats`); return r.data.data; },
  async start(studentId: string, flowKey: string) { const r = await apiClient.post<ApiSuccess<{ session: QuestionSession }>>("/questions/sessions", { studentId, flowKey }); return r.data.data.session; },
  async current(id: string) { const r = await apiClient.get<ApiSuccess<CurrentQuestion>>(`/questions/sessions/${id}/current`); return r.data.data; },
  async answer(id: string, answer: string | number | boolean) { const r = await apiClient.post<ApiSuccess<{ session: QuestionSession }>>(`/questions/sessions/${id}/answers`, { answer }); return r.data.data.session; },
  async skip(id: string) { const r = await apiClient.post<ApiSuccess<{ session: QuestionSession }>>(`/questions/sessions/${id}/skip`); return r.data.data.session; },
  async responses(id: string) { const r = await apiClient.get<ApiSuccess<{ responses: QuestionResponse[] }>>(`/questions/sessions/${id}/responses`); return r.data.data.responses; },
};
