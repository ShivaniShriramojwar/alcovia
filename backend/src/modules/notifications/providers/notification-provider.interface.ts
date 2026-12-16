import type { NotificationChannel } from "../notification.types.js";
export interface ProviderMessage { channel: NotificationChannel; recipient: string; subject?: string; body: string; idempotencyKey: string; }
export interface ProviderAcceptance { providerMessageId: string; acceptedAt: Date; }
export interface NotificationProvider { readonly name: string; readonly channel: NotificationChannel; send(message: ProviderMessage): Promise<ProviderAcceptance>; }
export class ProviderError extends Error { public constructor(message: string, public readonly retryable: boolean) { super(message); this.name = "ProviderError"; } }
