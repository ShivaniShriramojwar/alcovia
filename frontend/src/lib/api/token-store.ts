type TokenListener = (token: string | null) => void;
let accessToken: string | null = null;
const listeners = new Set<TokenListener>();
export const tokenStore = {
  get: () => accessToken,
  set(token: string | null) { accessToken = token; listeners.forEach((listener) => listener(token)); },
  clear() { this.set(null); },
  subscribe(listener: TokenListener) { listeners.add(listener); return () => listeners.delete(listener); },
};
