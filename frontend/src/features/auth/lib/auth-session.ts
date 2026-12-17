import axios from "axios";

const LOGOUT_STORAGE_KEY = "alcovia:auth:logout";
const REFRESH_LOCK_NAME = "alcovia:auth:refresh";

export const isInvalidRefreshSession = (error: unknown): boolean => {
  if (!axios.isAxiosError(error)) return false;
  return error.response?.status === 401 || error.response?.status === 403;
};

export const withRefreshLock = async <T>(refresh: () => Promise<T>): Promise<T> => {
  if (typeof navigator === "undefined" || !("locks" in navigator)) return refresh();
  return navigator.locks.request(REFRESH_LOCK_NAME, refresh);
};

export const broadcastLogout = (): void => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOGOUT_STORAGE_KEY, String(Date.now()));
  } catch {
    // The current tab is already cleared; storage may be unavailable in hardened browsers.
  }
};

export const subscribeToLogout = (listener: () => void): (() => void) => {
  if (typeof window === "undefined") return () => undefined;
  const handleStorage = (event: StorageEvent) => {
    if (event.key === LOGOUT_STORAGE_KEY) listener();
  };
  window.addEventListener("storage", handleStorage);
  return () => window.removeEventListener("storage", handleStorage);
};
