import { useState } from "react";
import { useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { DetailPageHeader } from "@/components/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { useStudent, useStudentParents } from "@/features/students/hooks/useStudents";
import { ONBOARDING_STAGES, studentName, type OnboardingStage } from "@/features/students/types/student.types";
import { getApiError } from "@/lib/api/client";
import { useCreateParentLink, useOnboarding, useTransitionOnboarding } from "../hooks/useOnboarding";
import { NEXT_STAGE, STAGE_LABELS } from "../types/onboarding.types";

export function OnboardingDetailsPage() {
  const { id } = useParams();
  const role = useAuthStore((state) => state.user?.role);
  const record = useOnboarding(id);
  const student = useStudent(record.data?.studentId);
  const parents = useStudentParents(record.data?.studentId);
  const transition = useTransitionOnboarding(record.data ?? { _id: id ?? "", studentId: "" });
  const link = useCreateParentLink(record.data?.studentId ?? "");
  const [message, setMessage] = useState("");
  const [secureLink, setSecureLink] = useState<string>();

  if (record.isLoading) return <div className="h-64 animate-pulse rounded-xl bg-muted" />;
  if (record.error || !record.data) return <Card><CardContent className="p-6"><p>{getApiError(record.error).error.message}</p><Button onClick={() => void record.mutate()}>Retry</Button></CardContent></Card>;
  const onboarding = record.data;
  const nextStage = NEXT_STAGE[onboarding.stage];
  const currentStageIndex = ONBOARDING_STAGES.indexOf(onboarding.stage);
  const move = async (stage: OnboardingStage, manual: boolean) => {
    const reason = manual ? window.prompt("Mandatory correction reason") : "standard-workflow-progress";
    if (!reason) return;
    try { await transition.trigger({ stage, reason, manual }); setMessage("Onboarding stage updated by the backend."); }
    catch (error) { setMessage(getApiError(error).error.message); }
  };
  const createLink = async () => {
    try {
      const result = await link.trigger(48);
      setSecureLink(`${window.location.origin}/parent/onboarding/${result.token}`);
      setMessage("A single-use parent link was generated. Share it securely.");
    } catch (error) { setMessage(getApiError(error).error.message); }
  };
  return <div className="space-y-6">
    <DetailPageHeader backTo="/onboarding" backLabel="Back to Onboarding" title={student.data ? studentName(student.data) : onboarding.studentId} description={`${STAGE_LABELS[onboarding.stage]} · initiated by ${onboarding.sourceType}`} />
    {message ? <p className="rounded-lg border p-3 text-sm">{message}</p> : null}
    <Card className="border-border/80 shadow-none"><CardHeader><CardTitle>Current status</CardTitle><p className="text-sm text-muted-foreground">Backend-owned onboarding progress and actions.</p></CardHeader><CardContent className="space-y-5">
      <div className="flex items-center justify-between gap-3"><div><p className="text-xs text-muted-foreground">Current stage</p><p className="text-xl font-semibold">{STAGE_LABELS[onboarding.stage]}</p></div><span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">{currentStageIndex + 1} of {ONBOARDING_STAGES.length}</span></div><div className="grid gap-2 sm:grid-cols-5">{ONBOARDING_STAGES.map((stage, index) => <div className="space-y-2" key={stage}><div className={`h-2 rounded-full ${index <= currentStageIndex ? "bg-primary" : "bg-muted"}`} /><p className="text-xs text-muted-foreground">{STAGE_LABELS[stage]}</p></div>)}</div><p className="text-sm text-muted-foreground">{parents.data?.length ?? 0} parent relationship(s)</p>
      <div className="flex flex-wrap gap-2">{nextStage && role === "ADMIN" ? <Button onClick={() => void move(nextStage, false)}>Move to {STAGE_LABELS[nextStage]}</Button> : null}{(role === "ADMIN" || role === "CRO") && onboarding.stage !== "active" ? <Button variant="outline" disabled={link.isMutating} onClick={() => void createLink()}>Generate parent link</Button> : null}</div>
      {role === "ADMIN" ? <div className="flex flex-wrap gap-2"><span className="text-sm text-muted-foreground">Admin correction:</span>{ONBOARDING_STAGES.filter((stage) => stage !== onboarding.stage).map((stage) => <Button size="sm" variant="outline" key={stage} onClick={() => void move(stage, true)}>{STAGE_LABELS[stage]}</Button>)}</div> : null}
      {secureLink ? <div className="rounded border p-3"><p className="text-xs text-muted-foreground">Secure link (shown only now)</p><p className="break-all text-sm">{secureLink}</p><Button className="mt-2" size="sm" onClick={() => void navigator.clipboard.writeText(secureLink)}>Copy</Button></div> : null}
    </CardContent></Card>
    <Card className="border-border/80 shadow-none"><CardHeader><CardTitle>Transition history</CardTitle></CardHeader><CardContent className="space-y-3">{onboarding.stageHistory.length ? [...onboarding.stageHistory].reverse().map((entry, index) => <div className="rounded-lg border p-4" key={`${entry.changedAt}-${index}`}><b>{entry.from ? STAGE_LABELS[entry.from] : "Started"} → {STAGE_LABELS[entry.to]}</b><p className="mt-1 text-sm text-muted-foreground">{new Date(entry.changedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} · {entry.reason}</p></div>) : <p className="text-sm text-muted-foreground">No transition history available.</p>}</CardContent></Card>
  </div>;
}
