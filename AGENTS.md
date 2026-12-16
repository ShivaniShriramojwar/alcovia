# Alcovia contributor guide

The runnable frontend lives in `frontend/`. Use feature folders with `components`, `pages`, `types`, `data`, `services`, and `hooks` where they add value.

## Working rules

- Preserve strict TypeScript and avoid `any`.
- Reuse `src/components/ui` and existing layout components.
- Keep workflow rules outside presentational components.
- Use `DemoStoreProvider` for cross-feature demo state and browser persistence.
- Treat payments, notifications, scheduling, and provider delivery as simulations until backend APIs exist.
- Use immutable state updates.
- Before handoff, run `npm run lint`, `npm run build`, and the TypeScript check from `frontend/`.

## Product rules

- All times and quiet-hour calculations use Asia/Kolkata.
- Payment and trial onboarding triggers must share one idempotent workflow entry point.
- Notification retries create a new attempt; they do not rewrite the failed attempt.
- Adaptive questions use deterministic conditions so prior answers cannot produce contradictory questions.
