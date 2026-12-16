# Notification delivery guarantees

MongoDB is the source of truth. Notification intent and a matching outbox record are persisted before a BullMQ job is created. The dispatcher atomically leases pending outbox records, uses deterministic BullMQ job IDs, and can reclaim expired leases after a restart.

The current Docker Compose configuration runs standalone MongoDB, not a replica set, so MongoDB multi-document transactions are unavailable. Unique event/idempotency keys and restart reconciliation provide safe retries, but a replica-set deployment is required for atomic business-record plus outbox commits.

BullMQ and providers cannot guarantee literal exactly-once external delivery across every crash boundary. Alcovia uses deterministic jobs, notification idempotency keys, attempt records, and provider idempotency keys to achieve effectively-once business behavior. Mock providers report `SENT` (provider acceptance), never `DELIVERED`. Delivery callbacks from future real providers may advance records to `DELIVERED`.

Reminders are persisted in MongoDB and represented by delayed BullMQ jobs. Asia/Kolkata quiet hours are 20:00–08:00; work falling in that window is moved to the next 08:00. BullMQ, not an in-memory timer, is the scheduler.
