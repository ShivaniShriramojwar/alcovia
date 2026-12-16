# Secret-scanning investigation

Investigation date: 2026-12-16 (Asia/Kolkata)

This was a read-only investigation of the 30 Gitleaks findings in `/tmp/alcovia-gitleaks.json`. No secret values are included. No files were modified, no credentials were rotated, and no baseline was created.

## Finding classifications

| File | Line | Rule ID | Classification | Reason |
|---|---:|---|---|---|
| `backend/config/env.ts` | 15 | `alcovia-jwt-secret` | D — False positive / stale duplicate | Legacy config copy outside the compiled `backend/src` tree; contains schema declarations, not a runtime credential. Remove or archive only after ownership confirmation in a later cleanup. |
| `backend/config/env.ts` | 16 | `alcovia-jwt-secret` | D — False positive / stale duplicate | Same stale configuration copy; no runtime import was found in the inspected source. |
| `backend/.env.example` | 12 | `alcovia-jwt-secret` | C — Safe environment placeholder | Example template intentionally documents a required variable and does not contain a live credential. |
| `backend/.env.example` | 13 | `alcovia-jwt-secret` | C — Safe environment placeholder | Example template intentionally documents a required variable and does not contain a live credential. |
| `backend/.env.example` | 19 | `alcovia-payment-secret` | C — Safe environment placeholder | Example provider secret placeholder; not a runtime secret. |
| `backend/.env.example` | 20 | `alcovia-payment-secret` | C — Safe environment placeholder | Example provider secret placeholder; not a runtime secret. |
| `backend/.env.example` | 12 | `generic-api-key` | C — Safe environment placeholder | Same example JWT variable; generic rule is broader than the project-specific rule. |
| `backend/src/config/env.ts` | 15 | `alcovia-jwt-secret` | D — False positive | Zod schema declaration for an environment variable; no assigned secret value. |
| `backend/src/config/env.ts` | 16 | `alcovia-jwt-secret` | D — False positive | Zod schema declaration for an environment variable; no assigned secret value. |
| `backend/src/config/env.ts` | 21 | `alcovia-payment-secret` | D — False positive | Schema/default declaration, not a live provider credential. Production validation rejects placeholders. |
| `backend/src/config/env.ts` | 22 | `alcovia-payment-secret` | D — False positive | Schema/default declaration, not a live provider credential. |
| `backend/tests/management.integration.test.mjs` | 12–13 | `alcovia-jwt-secret` | B — Synthetic test credential | Test-process environment values used to sign test tokens; preserve for test isolation. |
| `backend/tests/core-middleware.test.mjs` | 108–109 | `alcovia-jwt-secret` | B — Synthetic test credential | Child-process production logger test values; synthetic and scoped to the test. |
| `backend/tests/core-middleware.test.mjs` | 110–111 | `alcovia-payment-secret` | B — Synthetic test credential | Child-process provider values used only to satisfy production validation in the logger test. |
| `backend/tests/env.validation.test.mjs` | 7, 23 | `alcovia-jwt-secret` | B — Synthetic test credential | Unit-test fixtures for production validation. |
| `backend/tests/env.validation.test.mjs` | 7, 24 | `alcovia-payment-secret` | B — Synthetic test credential | Unit-test fixtures for independent provider-secret validation. |
| `backend/tests/env.validation.test.mjs` | 8 | `alcovia-payment-secret` | B — Synthetic test credential | Unit-test fixture for production validation. |
| `backend/tests/env.validation.test.mjs` | 18 | `alcovia-payment-secret` | B — Synthetic test credential | Placeholder rejection test fixture. |
| `backend/tests/payments-onboarding.integration.test.mjs` | 11–12 | `alcovia-jwt-secret` | B — Synthetic test credential | Test-only JWT configuration. |
| `backend/tests/payments-onboarding.integration.test.mjs` | 13–14 | `alcovia-payment-secret` | B — Synthetic test credential | Test-only provider signature/webhook fixtures. |
| `backend/tests/auth.integration.test.mjs` | 13–14 | `alcovia-jwt-secret` | B — Synthetic test credential | Test-only authentication secrets. |

The JSON contains 30 findings because several lines trigger both project-specific and generic rules. No finding was classified as a confirmed real credential from the inspected non-secret source lines. The actual local `backend/.env` was not included in the report findings and was not inspected for values.

## Custom-rule investigation

- `alcovia-jwt-secret` matches any assignment-like text containing JWT secret names and a long non-whitespace value. This intentionally catches real assignments but also matches schema declarations and synthetic test assignments.
- `alcovia-payment-secret` behaves similarly for Razorpay key/webhook names.
- `generic-api-key` is a default broad rule and overlaps with the example JWT assignment.

The project-specific expressions are assignment-oriented but do not distinguish `process.env`/test fixtures from schema keys or placeholders. Narrow remediation should target safe declaration/example contexts rather than globally disabling rules or excluding all tests.

## Duplicate environment configuration

`backend/config/env.ts` and `backend/src/config/env.ts` are not identical.

- `backend/src/config/env.ts` is the active compiled source imported by `backend/src/server.ts`, middleware, services and scripts. It contains the complete current schema and production validation.
- `backend/config/env.ts` is outside the configured `backend/tsconfig.json` `rootDir`/include (`src/**/*.ts`) and is not imported by the inspected runtime source. It is a stale/legacy duplicate with a smaller schema.

Neither file was deleted during this investigation. Ownership should be confirmed before a separate cleanup change removes or archives the stale copy.

## Remediation recommendations

1. Do not rotate anything based solely on these findings; the reviewed source findings are placeholders, declarations or synthetic tests.
2. Keep synthetic test fixtures because they validate auth/payment behavior, but consider adding narrowly scoped rule logic for test assignment syntax if the team wants lower noise.
3. Keep `.env.example` scanned; classify its placeholders rather than excluding the file.
4. Add a narrow allowlist only for the known stale duplicate path or declaration pattern after team approval; do not globally suppress `generic-api-key`.
5. Confirm the real local `.env` is excluded by configuration and separately verify it is not tracked in the actual Git hosting repository.
6. Decide in a later, explicitly approved cleanup whether `backend/config/env.ts` should be removed or archived; it should not remain as an ambiguous second configuration source.

## Verification status

No remediation was performed because the request required investigation before modification. The requested post-remediation Gitleaks scan, typecheck, build and test run must occur after approved rule/source changes. No claim is made that all findings are currently eliminated.
