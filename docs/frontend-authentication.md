# Frontend authentication integration

- `VITE_API_BASE_URL` must point to the backend API prefix, for example `http://localhost:4000/api/v1`.
- Axios sends credentials so the backend can rotate its opaque HttpOnly refresh cookie.
- JWT access tokens exist only in JavaScript memory and are never persisted.
- A single shared refresh promise coordinates simultaneous `401` responses; each original request is retried at most once.
- The backend allows explicit configured CORS origins with credentials. No wildcard origin was introduced.
- The refresh cookie is `HttpOnly`, secure in production, and scoped to `/api/v1/auth`. It uses `SameSite=None` in production so the Vercel frontend can restore sessions through the cross-site API deployment, and `SameSite=Lax` outside production.
- The backend currently has no explicit CSRF token middleware. The narrow cookie path, explicit credentialed CORS origins, and bearer access tokens reduce exposure, but a synchronizer or signed double-submit token should be considered for additional cross-site request protection.
- Backend RBAC and resource policies remain authoritative; frontend guards exist only for navigation and user experience.
