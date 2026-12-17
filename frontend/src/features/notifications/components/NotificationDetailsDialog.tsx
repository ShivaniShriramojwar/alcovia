import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { getApiError } from "@/lib/api/client";
import { markAllNotificationsRead, markNotificationRead, useNotification, useNotificationAttempts, useRetryNotification } from "../hooks/useNotifications";
import { NotificationStatusBadge } from "./NotificationStatusBadge";

const format = (value: string | null) => value ? new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "—";

export function NotificationDetailsDialog({ id, open, onOpenChange }: { id?: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  const role = useAuthStore((state) => state.user?.role);
  const notification = useNotification(open ? id : undefined);
  const attempts = useNotificationAttempts(open ? id : undefined);
  const retry = useRetryNotification(id ?? "");
  const item = notification.data;
  const canRetry = (role === "ADMIN" || role === "CRO") && (item?.status === "FAILED" || item?.status === "CANCELLED");

  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
    <DialogHeader><DialogTitle>Notification details</DialogTitle><DialogDescription>Provider acceptance and confirmed delivery are shown as different states.</DialogDescription></DialogHeader>
    {notification.isLoading ? <div className="h-48 animate-pulse rounded bg-muted" /> : notification.error ? <div><p>{getApiError(notification.error).error.message}</p><Button onClick={() => void notification.mutate()}>Retry load</Button></div> : item ? <div className="space-y-5">
      <div className="flex justify-between rounded-lg border p-3"><div><b>{item.title}</b><p className="mt-1 text-sm text-muted-foreground">{item.message}</p></div><NotificationStatusBadge status={item.status} /></div>
      <dl className="grid gap-3 text-sm sm:grid-cols-[160px_1fr]">
        <dt className="text-muted-foreground">Student ID</dt><dd>{item.studentId}</dd>
        <dt className="text-muted-foreground">Recipient</dt><dd>{item.recipient.email ?? item.recipient.phone ?? "In-app recipient"}</dd>
        <dt className="text-muted-foreground">Channel</dt><dd>{item.channel}</dd>
        <dt className="text-muted-foreground">Template</dt><dd>{item.templateKey}</dd>
        <dt className="text-muted-foreground">Created</dt><dd>{format(item.createdAt)}</dd>
        <dt className="text-muted-foreground">Provider accepted</dt><dd>{format(item.providerAcceptedAt)}</dd>
        <dt className="text-muted-foreground">Delivered</dt><dd>{format(item.deliveredAt)}</dd>
        <dt className="text-muted-foreground">Read</dt><dd>{format(item.readAt)}</dd>
      </dl>
      <div className="flex flex-wrap gap-2">{!item.readAt ? <Button variant="outline" onClick={() => void markNotificationRead(item._id)}>Mark as read</Button> : null}<Button variant="outline" onClick={() => void markAllNotificationsRead()}>Mark all as read</Button></div>
      {item.failureReason ? <p className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">{item.failureReason}</p> : null}
      <div><h3 className="font-semibold">Delivery attempts</h3>{attempts.isLoading ? <div className="mt-2 h-20 animate-pulse bg-muted" /> : attempts.error ? <p className="text-sm text-destructive">{getApiError(attempts.error).error.message}</p> : attempts.data?.length ? <div className="mt-2 space-y-2">{attempts.data.map((attempt) => <div className="rounded border p-3 text-sm" key={attempt._id}><b>Attempt #{attempt.attemptNumber} · {attempt.status}</b><p className="text-muted-foreground">{attempt.provider} · {attempt.channel} · {format(attempt.startedAt)}</p>{attempt.failureReason ? <p className="text-destructive">{attempt.failureReason}</p> : null}</div>)}</div> : <p className="mt-2 text-sm text-muted-foreground">No provider attempts yet.</p>}</div>
      {canRetry ? <Button disabled={retry.isMutating} onClick={async () => { if (!window.confirm("Retry this notification through the backend?")) return; try { await retry.trigger(); } catch { await notification.mutate(); } }}>{retry.isMutating ? "Requesting retry…" : "Retry notification"}</Button> : null}
      {retry.error ? <p className="text-sm text-destructive">{getApiError(retry.error).error.message}</p> : null}
    </div> : null}
  </DialogContent></Dialog>;
}
