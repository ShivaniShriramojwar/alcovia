import type { ApiSuccess } from "@/features/auth/types/auth.types";
import { apiClient } from "@/lib/api/client";
import type { AdvanceSimulationResponse, SimulationActivity, SimulationStatus } from "../types/simulation.types";
export const simulationApi = {
  async status() { const response = await apiClient.get<ApiSuccess<SimulationStatus>>("/simulation"); return response.data.data; },
  async history() { const response = await apiClient.get<ApiSuccess<{ activity: SimulationActivity[] }>>("/simulation/history"); return response.data.data.activity; },
  async start(studentId: string, at: string) { const response = await apiClient.post<ApiSuccess<SimulationStatus>>("/simulation/start", { studentId, at }); return response.data.data; },
  async advance(hours: number) { const response = await apiClient.post<ApiSuccess<AdvanceSimulationResponse>>("/simulation/advance", { hours }); return response.data.data; },
  async pause() { const response = await apiClient.post<ApiSuccess<SimulationStatus>>("/simulation/pause"); return response.data.data; },
  async resume() { const response = await apiClient.post<ApiSuccess<SimulationStatus>>("/simulation/resume"); return response.data.data; },
  async reset() { const response = await apiClient.post<ApiSuccess<SimulationStatus>>("/simulation/reset"); return response.data.data; },
};
