import { domainEvents } from "../../shared/events/domain-events.js";
import { automationService } from "./automation.service.js";
let unsubscribe: (() => void) | undefined;
export const startAutomationEngine = (): void => { unsubscribe ??= domainEvents.subscribe((event) => automationService.handleEvent(event)); };
export const stopAutomationEngine = (): void => { unsubscribe?.(); unsubscribe = undefined; };
export { automationRouter } from "./automation.routes.js";
