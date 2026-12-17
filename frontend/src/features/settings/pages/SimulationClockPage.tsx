import { useState } from "react";
import { FastForward, Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useStudents } from "@/features/students/hooks/useStudents";
import { studentName } from "@/features/students/types/student.types";
import { getApiError } from "@/lib/api/client";
import { useAdvanceSimulation, useSimulationHistory, useSimulationLifecycle, useSimulationStatus, useStartSimulation } from "../hooks/useSimulation";
import type { SimulationResults } from "../types/simulation.types";

const formatIst = (value: string) => new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
const initialLocal = () => {
  const now = new Date(); const ist = new Date(now.getTime() + 330 * 60_000);
  ist.setUTCHours(18, 0, 0, 0);
  return ist.toISOString().slice(0, 16);
};
const toUtc = (localIst: string) => new Date(new Date(`${localIst}:00.000Z`).getTime() - 330 * 60_000).toISOString();
const resultLabels: Array<[keyof SimulationResults, string]> = [
  ["dueDiscovered", "Due discovered"], ["processed", "Processed"], ["deferred", "Quiet-hours deferrals"],
  ["skippedStage", "Skipped: stage changed"], ["skippedFormCompleted", "Skipped: form completed"],
  ["duplicatesPrevented", "Duplicates prevented"], ["escalationsTriggered", "Escalations"], ["notificationsCreated", "Notifications created"],
];

export function SimulationClockPage() {
  const status = useSimulationStatus();
  const history = useSimulationHistory();
  const students = useStudents({ page: 1, limit: 100 });
  const start = useStartSimulation();
  const advance = useAdvanceSimulation();
  const lifecycle = useSimulationLifecycle();
  const [studentId, setStudentId] = useState("");
  const [initialAt, setInitialAt] = useState(initialLocal);
  const [customHours, setCustomHours] = useState("4");
  const [results, setResults] = useState<SimulationResults | null>(null);
  const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null);
  const run = status.data?.run;
  const busy = start.isMutating || advance.isMutating || lifecycle.isMutating || run?.processing;
  const execute = async (action: () => Promise<void>, message: string) => {
    setFeedback(null);
    try { await action(); setFeedback({ error: false, text: message }); }
    catch (error) { setFeedback({ error: true, text: getApiError(error).error.message }); }
  };
  const advanceBy = (hours: number) => execute(async () => { const response = await advance.trigger(hours); setResults(response.results); }, `Simulation advanced by ${hours} hour(s).`);

  if (status.isLoading) return <div className="h-64 animate-pulse rounded bg-muted" />;
  if (status.error) return <p role="alert" className="text-destructive">{getApiError(status.error).error.message}</p>;
  if (!status.data?.enabled) return <div className="rounded border border-amber-300 bg-amber-50 p-4 text-amber-900">Simulation is disabled by backend configuration. Set SIMULATION_ENABLED=true in the hosted demo environment to enable it.</div>;

  return <div className="mx-auto w-full max-w-screen-xl space-y-6">
    <div><h1 className="text-2xl font-semibold">Simulation Clock</h1><p className="mt-1 text-sm text-muted-foreground">Advance an isolated backend clock and process real reminder rules through the mock notification pipeline.</p></div>
    {feedback ? <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "rounded border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" : "rounded border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700"}>{feedback.text}</p> : null}
    <Card><CardHeader><CardTitle>Current simulation time</CardTitle></CardHeader><CardContent className="space-y-4">
      {run ? <><p className="text-3xl font-semibold">{formatIst(run.currentAt)} IST</p><p className="text-sm">Status: <b>{run.status}</b> · Run {run._id}</p></> : <p className="rounded border border-dashed p-4 text-sm text-muted-foreground">No active run. Select a student with a scheduled reminder and an initial time.</p>}
      <p className="text-sm text-muted-foreground">Timezone Asia/Kolkata · reminder interval {status.data.settings.intervalHours}h · quiet hours {status.data.settings.quietStartHour}:00–{status.data.settings.quietEndHour}:00 · maximum {status.data.settings.maxReminders}</p>
      {!run ? <div className="grid gap-3 md:grid-cols-3"><label className="text-sm">Student<Select value={studentId} onValueChange={(value) => setStudentId(value ?? "")}><SelectTrigger className="mt-1"><SelectValue placeholder="Select development student" /></SelectTrigger><SelectContent>{(students.data?.students ?? []).map((student) => <SelectItem key={student._id} value={student._id}>{studentName(student)}</SelectItem>)}</SelectContent></Select></label><label className="text-sm">Initial time (IST)<Input className="mt-1" type="datetime-local" value={initialAt} onChange={(event) => setInitialAt(event.target.value)} /></label><Button className="mt-6" disabled={!studentId || !initialAt || busy} onClick={() => void execute(async () => { await start.trigger({ studentId, at: toUtc(initialAt) }); setResults(null); }, "Simulation started.")}>Start simulation</Button></div> : null}
    </CardContent></Card>
    {run ? <Card><CardHeader><CardTitle>Time controls</CardTitle></CardHeader><CardContent className="space-y-4">
      <div className="flex flex-wrap gap-2">{[1, 4, 8, 24].map((hours) => <Button key={hours} variant="outline" disabled={busy || run.status !== "ACTIVE"} onClick={() => void advanceBy(hours)}><FastForward className="mr-2 size-4" />+{hours === 24 ? "1 day" : `${hours}h`}</Button>)}</div>
      <div className="flex max-w-md gap-2"><label className="flex-1 text-sm">Custom hours<Input className="mt-1" type="number" min="0.25" step="0.25" value={customHours} onChange={(event) => setCustomHours(event.target.value)} /></label><Button className="mt-6" variant="outline" disabled={busy || run.status !== "ACTIVE" || !(Number(customHours) > 0)} onClick={() => void advanceBy(Number(customHours))}>Advance</Button></div>
      <div className="flex gap-2">{run.status === "ACTIVE" ? <Button variant="outline" disabled={busy} onClick={() => void execute(async () => { await lifecycle.trigger("pause"); }, "Simulation paused.")}><Pause className="mr-2 size-4" />Pause</Button> : <Button variant="outline" disabled={busy} onClick={() => void execute(async () => { await lifecycle.trigger("resume"); }, "Simulation resumed.")}><Play className="mr-2 size-4" />Resume</Button>}<Button variant="destructive" disabled={busy} onClick={() => { if (window.confirm("Reset this isolated simulation run? Real reminders are not changed.")) void execute(async () => { await lifecycle.trigger("reset"); setResults(null); }, "Simulation reset."); }}><RotateCcw className="mr-2 size-4" />Reset</Button></div>
    </CardContent></Card> : null}
    <Card><CardHeader><CardTitle>Latest processing results</CardTitle></CardHeader><CardContent>{results ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{resultLabels.map(([key, label]) => <div className="rounded border p-3" key={key}><p className="text-xs text-muted-foreground">{label}</p><p className="text-2xl font-semibold">{results[key]}</p></div>)}</div> : <p className="text-sm text-muted-foreground">Advance an active run to see backend processing results.</p>}</CardContent></Card>
    <Card><CardHeader><CardTitle>Activity history</CardTitle></CardHeader><CardContent>{history.isLoading ? <div className="h-24 animate-pulse rounded bg-muted" /> : history.error ? <p className="text-destructive">{getApiError(history.error).error.message}</p> : history.data?.length ? <div className="space-y-2">{[...history.data].reverse().map((item, index) => <div className="grid gap-1 rounded border p-3 text-sm md:grid-cols-[12rem_12rem_1fr]" key={`${item.simulatedAt}-${index}`}><span>{formatIst(item.simulatedAt)}</span><b>{item.event.replaceAll("_", " ")}</b><span>{item.result}{item.originalDueAt ? ` · due ${formatIst(item.originalDueAt)}` : ""}{item.processingAt ? ` · processing ${formatIst(item.processingAt)}` : ""}</span></div>)}</div> : <p className="text-sm text-muted-foreground">No backend simulation activity yet.</p>}</CardContent></Card>
  </div>;
}
