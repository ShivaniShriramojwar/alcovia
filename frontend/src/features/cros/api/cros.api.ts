import type { ApiSuccess } from "@/features/auth/types/auth.types";
import type { StudentRecord } from "@/features/students/types/student.types";
import { apiClient } from "@/lib/api/client";
import type { CroCreateInput, CroDto, CroWorkload } from "../types/cro.types";
export const crosApi = {
  async list(){ const r=await apiClient.get<ApiSuccess<{cros:CroDto[]}>>("/cros"); return r.data.data.cros; },
  async get(id:string){ const r=await apiClient.get<ApiSuccess<{cro:CroDto}>>(`/cros/${id}`); return r.data.data.cro; },
  async me(){ const r=await apiClient.get<ApiSuccess<{cro:CroDto}>>("/cros/me"); return r.data.data.cro; },
  async create(input:CroCreateInput){ const r=await apiClient.post<ApiSuccess<{cro:CroDto}>>("/cros",input); return r.data.data.cro; },
  async update(id:string,employeeCode:string){ const r=await apiClient.patch<ApiSuccess<{cro:CroDto}>>(`/cros/${id}`,{employeeCode}); return r.data.data.cro; },
  async active(id:string,isActive:boolean){ const r=await apiClient.patch<ApiSuccess<{cro:CroDto}>>(`/cros/${id}/active`,{isActive}); return r.data.data.cro; },
  async students(id:string){ const r=await apiClient.get<ApiSuccess<{students:StudentRecord[]}>>(`/cros/${id}/students`); return r.data.data.students; },
  async workload(){ const r=await apiClient.get<ApiSuccess<{workload:CroWorkload[]}>>("/cros/workload"); return r.data.data.workload; },
};
