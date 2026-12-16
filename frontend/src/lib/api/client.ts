import axios, { AxiosError } from "axios";
import { installInterceptors } from "./interceptors";
import type { ApiError } from "@/features/auth/types/auth.types";
const baseURL = import.meta.env.VITE_API_BASE_URL;
if (!baseURL) console.warn("VITE_API_BASE_URL is not configured");
export const apiClient = axios.create({ baseURL, timeout: 10_000, withCredentials: true, headers: { Accept: "application/json", "Content-Type": "application/json" } });
installInterceptors(apiClient);
export const getApiError = (error: unknown): ApiError => {
  if (error instanceof AxiosError && error.response?.data && typeof error.response.data === "object" && "error" in error.response.data) return error.response.data as ApiError;
  return { success: false, error: { code: "NETWORK_ERROR", message: error instanceof Error ? error.message : "Unable to contact the server" } };
};
