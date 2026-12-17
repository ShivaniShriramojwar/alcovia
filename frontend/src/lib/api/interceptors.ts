import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from "axios";
import { tokenStore } from "./token-store";
import type { AuthResponse, ApiSuccess } from "@/features/auth/types/auth.types";
import { withRefreshLock } from "@/features/auth/lib/auth-session";

interface RetryRequest extends InternalAxiosRequestConfig { _retry?: boolean; }
let refreshPromise: Promise<string> | null = null;
let authFailureHandler: ((error: unknown) => void) | undefined;
export const setAuthFailureHandler = (handler: (error: unknown) => void) => { authFailureHandler = handler; };
const isAuthEndpoint = (url?: string) => Boolean(url && ["/auth/login", "/auth/refresh"].some((path) => url.endsWith(path)));

const refreshAccessToken = async (baseURL: string | undefined): Promise<string> => {
  refreshPromise ??= withRefreshLock(() => axios.post<ApiSuccess<AuthResponse>>("/auth/refresh", undefined, { baseURL, withCredentials: true, timeout: 10_000 }))
    .then(({ data }) => { tokenStore.set(data.data.accessToken); return data.data.accessToken; })
    .finally(() => { refreshPromise = null; });
  return refreshPromise;
};

export const installInterceptors = (client: AxiosInstance): void => {
  client.interceptors.request.use((config) => { const token = tokenStore.get(); if (token) config.headers.Authorization = `Bearer ${token}`; return config; });
  client.interceptors.response.use((response) => response, async (error: AxiosError) => {
    const request = error.config as RetryRequest | undefined;
    if (error.response?.status !== 401 || !request || request._retry || isAuthEndpoint(request.url)) return Promise.reject(error);
    request._retry = true;
    try { request.headers.Authorization = `Bearer ${await refreshAccessToken(client.defaults.baseURL)}`; return client(request); }
    catch (refreshError) { authFailureHandler?.(refreshError); return Promise.reject(refreshError); }
  });
};
