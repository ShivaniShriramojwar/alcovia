import type { ApiSuccess } from "@/features/auth/types/auth.types";
import type { StudentRecord } from "@/features/students/types/student.types";
import { apiClient } from "@/lib/api/client";
import type { GuardianDto, GuardianInput, ParentDto, ParentInput, ParentListData } from "../types/parent.types";
export const parentsApi = {
  async list(query: { page: number; limit: number; search?: string }): Promise<ParentListData> { const response = await apiClient.get<ApiSuccess<ParentListData>>("/parents", { params: query }); return response.data.data; },
  async get(id: string): Promise<ParentDto> { const response = await apiClient.get<ApiSuccess<{ parent: ParentDto }>>(`/parents/${id}`); return response.data.data.parent; },
  async me(): Promise<ParentDto> { const response = await apiClient.get<ApiSuccess<{ parent: ParentDto }>>("/parents/me"); return response.data.data.parent; },
  async create(input: ParentInput): Promise<ParentDto> { const response = await apiClient.post<ApiSuccess<{ parent: ParentDto }>>("/parents", input); return response.data.data.parent; },
  async update(id: string, input: Partial<ParentInput>): Promise<ParentDto> { const response = await apiClient.patch<ApiSuccess<{ parent: ParentDto }>>(`/parents/${id}`, input); return response.data.data.parent; },
  async children(id: string): Promise<StudentRecord[]> { const response = await apiClient.get<ApiSuccess<{ students: StudentRecord[] }>>(`/parents/${id}/children`); return response.data.data.students; },
  async associate(id: string, input: GuardianInput): Promise<GuardianDto> { const response = await apiClient.post<ApiSuccess<{ guardian: GuardianDto }>>(`/parents/${id}/students/${input.studentId}`, { relationship: input.relationship, isPrimary: input.isPrimary }); return response.data.data.guardian; },
  async remove(id: string, studentId: string): Promise<void> { await apiClient.delete(`/parents/${id}/students/${studentId}`); },
};
