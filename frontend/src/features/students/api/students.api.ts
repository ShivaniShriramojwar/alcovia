import type { ApiSuccess } from "@/features/auth/types/auth.types";
import { apiClient } from "@/lib/api/client";
import type { CroProfile, ParentRecord, StudentInput, StudentListData, StudentListQuery, StudentRecord, StudentUpdateInput } from "../types/student.types";

const queryString = (query: StudentListQuery): string => {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => { if (value !== undefined && value !== "") params.set(key, String(value)); });
  const value = params.toString();
  return value ? `?${value}` : "";
};

export const studentsApi = {
  async list(query: StudentListQuery): Promise<StudentListData> { const response = await apiClient.get<ApiSuccess<StudentListData>>(`/students${queryString(query)}`); return response.data.data; },
  async get(studentId: string): Promise<StudentRecord> { const response = await apiClient.get<ApiSuccess<{ student: StudentRecord }>>(`/students/${studentId}`); return response.data.data.student; },
  async create(input: StudentInput): Promise<StudentRecord> { const response = await apiClient.post<ApiSuccess<{ student: StudentRecord }>>("/students", input); return response.data.data.student; },
  async update(studentId: string, input: StudentUpdateInput): Promise<StudentRecord> { const response = await apiClient.patch<ApiSuccess<{ student: StudentRecord }>>(`/students/${studentId}`, input); return response.data.data.student; },
  async assignCro(studentId: string, assignedCroId: string): Promise<StudentRecord> { const response = await apiClient.put<ApiSuccess<{ student: StudentRecord }>>(`/students/${studentId}/cro`, { croId: assignedCroId }); return response.data.data.student; },
  async parents(studentId: string): Promise<ParentRecord[]> { const response = await apiClient.get<ApiSuccess<{ parents: ParentRecord[] }>>(`/students/${studentId}/parents`); return response.data.data.parents; },
  async assignedCro(studentId: string): Promise<CroProfile | null> { const response = await apiClient.get<ApiSuccess<{ cro: CroProfile | null }>>(`/students/${studentId}/cro`); return response.data.data.cro; },
  async cros(): Promise<CroProfile[]> { const response = await apiClient.get<ApiSuccess<{ cros: CroProfile[] }>>("/cros"); return response.data.data.cros; },
};
