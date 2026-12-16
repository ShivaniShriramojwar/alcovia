# Alcovia

Alcovia is a React/Vite frontend with an Express/TypeScript backend for student onboarding, payments, adaptive questions, notifications and engagement. MongoDB is the source of truth and Redis powers BullMQ queues.

Prerequisites: Node.js 20+, npm, MongoDB and Redis. From the repository root:

```bash
cp backend/.env.example backend/.env   # fill local values; never commit it
cp frontend/.env.example frontend/.env
cd backend && npm install && npm run typecheck && npm run build
cd ../frontend && npm install && npm run dev
```

Start MongoDB and Redis locally (or with your approved Docker/Compose setup) on the hosts/ports in `backend/.env` (`27017` and `6379` by default). Start the API with `cd backend && npm run dev`; its server starts the notification, reminder and engagement workers. For a production-style process use `npm run build && npm start`.

Verification:

```bash
cd backend && npm test
cd ../frontend && npm run lint && npm run typecheck && npm run build
```

Razorpay and notification channels are currently simulated/mock adapters until real provider credentials, signed webhooks and deployment configuration are supplied. Do not place secrets in frontend variables; only `VITE_*` values are browser-visible.
