# Frontend authentication integration

- `VITE_API_BASE_URL` must point to the backend API prefix, for example `http://localhost:4000/api/v1`.
- Axios sends credentials so the backend can rotate its opaque HttpOnly refresh cookie.
- JWT access tokens exist only in JavaScript memory and are never persisted.
- A single shared refresh promise coordinates simultaneous `401` responses; each original request is retried at most once.
- The backend allows explicit configured CORS origins with credentials. No wildcard origin was introduced.
- The refresh cookie is `HttpOnly`, `SameSite=Lax`, secure in production, and scoped to `/api/v1/auth`.
- The backend currently has no explicit CSRF token middleware. `SameSite=Lax`, the narrow cookie path, explicit CORS origins, and bearer access tokens reduce exposure, but a synchronizer or signed double-submit token should be considered if frontend and API deployment topology requires cross-site cookies.
- Backend RBAC and resource policies remain authoritative; frontend guards exist only for navigation and user experience.
