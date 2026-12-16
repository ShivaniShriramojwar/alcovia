import { randomUUID } from "node:crypto";
import { ProviderError, type NotificationProvider } from "./notification-provider.interface.js";
export const mockEmailProvider: NotificationProvider = { name: "mock-email", channel: "EMAIL", async send(message) { if (message.body.includes("[FAIL_PERMANENT]")) throw new ProviderError("Mock permanent email failure", false); if (message.body.includes("[FAIL_RETRYABLE]")) throw new ProviderError("Mock retryable email failure", true); return { providerMessageId: `mock-email-${randomUUID()}`, acceptedAt: new Date() }; } };
