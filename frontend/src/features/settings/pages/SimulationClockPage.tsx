import { FastForward, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDemoStore } from "@/store/demo-store";

function formatIst(value: string) {
  return new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
}

export function SimulationClockPage() {
  const { simulatedNow, settings, advanceHours, resetDemo } = useDemoStore();
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hourCycle: "h23" }).format(new Date(simulatedNow)));
  const quiet = hour >= settings.quietStartHour || hour < settings.quietEndHour;
  return <div className="mx-auto w-full max-w-4xl space-y-6">
    <div><h1 className="text-2xl font-semibold">Simulation Clock Preview</h1><p className="mt-1 text-sm text-muted-foreground">Preview IST clock and quiet-hour calculations without changing your computer clock.</p></div>
    <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">Preview only: advancing this clock does not execute backend queues or create notification records. Use backend automation integration tests to verify scheduler effects.</p>
    <Card><CardHeader><CardTitle>Current simulated time</CardTitle></CardHeader><CardContent className="space-y-5"><p className="text-3xl font-semibold">{formatIst(simulatedNow)} IST</p><div className={`rounded-lg border p-3 text-sm ${quiet ? "border-amber-200 bg-amber-50 text-amber-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>{quiet ? `Quiet hours are active. Due reminders wait until ${settings.quietEndHour}:00.` : "Delivery window is open."}</div><div className="flex flex-wrap gap-2">{[1,4,8,12,24].map((hours) => <Button key={hours} variant="outline" onClick={() => advanceHours(hours)}><FastForward className="mr-2 size-4" />+{hours}h</Button>)}</div></CardContent></Card>
    <Card><CardHeader><CardTitle>Quiet-hours calculation example</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground"><p>A reminder due at 10:00 PM is inside the default 8:00 PM–8:00 AM quiet window, so the backend scheduler should postpone it to 8:00 AM the next day. This page previews the time window only.</p></CardContent></Card>
    <Button variant="outline" onClick={resetDemo}><RotateCcw className="mr-2 size-4" />Reset demo data</Button>
  </div>;
}
