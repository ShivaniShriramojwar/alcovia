import { randomUUID } from "node:crypto";
import { ProviderError, type NotificationProvider } from "./notification-provider.interface.js";
export const mockSmsProvider: NotificationProvider = { name: "mock-sms", channel: "SMS", async send(message) { if (message.body.includes("[FAIL_PERMANENT]")) throw new ProviderError("Mock permanent SMS failure", false); if (message.body.includes("[FAIL_RETRYABLE]")) throw new ProviderError("Mock retryable SMS failure", true); return { providerMessageId: `mock-sms-${randomUUID()}`, acceptedAt: new Date() }; } };
