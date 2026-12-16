# One-time administrator bootstrap

The bootstrap command creates the initial `ADMIN` account only when the configured email does not already exist. It never resets or overwrites an existing administrator password. Re-running it for the same administrator is safe and makes no changes.

1. Provide `ADMIN_BOOTSTRAP_NAME`, `ADMIN_BOOTSTRAP_EMAIL` and `ADMIN_BOOTSTRAP_PASSWORD` through the deployment secret manager or a temporary process environment. Do not commit them or add them to `.env.example` as real values.
2. Use a unique password of at least 16 characters containing uppercase and lowercase letters, a number and a symbol.
3. Run `npm run bootstrap:admin` from `backend/` in a controlled environment with the production MongoDB connection configured.
4. Verify account creation through the normal login flow and confirm the returned role is `ADMIN`; do not expect the password or token to be logged.
5. Remove the temporary bootstrap variables from the deployment environment/CI job immediately after successful creation. Rotate the password through the approved administrator-management process if it was shared beyond the bootstrap operator.

The script uses the existing bcrypt configuration and stores only a password hash. It logs only the user identifier and generic outcome messages. It has no public registration route.
