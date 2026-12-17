import { Activity, CircleCheck, CreditCard, GraduationCap, UserRound, UsersRound } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, LoadingSkeleton } from "@/components/shared";
import { useStudents } from "@/features/students/hooks/useStudents";
import { usePayments } from "@/features/payments/hooks/usePayments";
import { useTrials } from "@/features/trials/hooks/useTrials";
import { useEngagementDashboard } from "@/features/engagement/hooks/useEngagement";
import { getApiError } from "@/lib/api/client";
import { ONBOARDING_STAGES } from "@/features/students/types/student.types";
import { STAGE_LABELS } from "@/features/onboarding/types/onboarding.types";

const stageColors = ["bg-blue-500", "bg-amber-500", "bg-violet-500", "bg-indigo-500", "bg-emerald-500"];
const kpiMeta = [
  ["Students", GraduationCap, "bg-indigo-50 text-indigo-600"],
  ["Active", Activity, "bg-emerald-50 text-emerald-600"],
  ["Payments", CreditCard, "bg-blue-50 text-blue-600"],
  ["Successful payments", CircleCheck, "bg-teal-50 text-teal-600"],
  ["Inactive students", UserRound, "bg-slate-100 text-slate-600"],
] as const;

export function DashboardPage() {
  const students = useStudents({ page: 1, limit: 100 });
  const payments = usePayments({ page: 1, limit: 100 });
  const trials = useTrials();
  const engagement = useEngagementDashboard();
  const retry = () => { void students.mutate(); void payments.mutate(); void trials.mutate(); void engagement.mutate(); };
  const error = students.error ?? payments.error ?? trials.error ?? engagement.error;
  if (error) return <div className="mx-auto w-full max-w-screen-2xl py-8"><Card><CardContent className="space-y-3 p-6"><p role="alert">{getApiError(error).error.message}</p><Button onClick={retry}>Retry dashboard</Button></CardContent></Card></div>;
  const loading = students.isLoading || payments.isLoading || trials.isLoading || engagement.isLoading;
  const records = students.data?.students ?? [];
  const paymentRows = payments.data?.payments ?? [];
  const trialRows = trials.data ?? [];
  const stageCount = (stage: string) => records.filter((student) => student.onboardingStage === stage).length;
  const totalStudents = records.length;
  return <div className="mx-auto w-full max-w-screen-2xl space-y-8">
    <header><p className="text-sm font-medium text-primary">Admin overview</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">Dashboard</h1><p className="mt-2 text-muted-foreground">A live view of student operations, payments, onboarding and engagement.</p></header>
    {loading ? <LoadingSkeleton variant="cards" rows={5} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 [&>*]:h-44" /> : <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{kpiMeta.map(([label, Icon, accent], index) => { const value = index === 0 ? totalStudents : index === 1 ? stageCount("active") : index === 2 ? paymentRows.length : index === 3 ? paymentRows.filter((payment) => payment.status === "success").length : engagement.data?.inactiveStudents ?? 0; return <Card className="border-border/80 shadow-none" key={label}><CardContent className="flex min-h-44 flex-col justify-between p-5"><div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">{label}</p><span className={`grid size-9 place-items-center rounded-lg ${accent}`}><Icon aria-hidden="true" className="size-4" /></span></div><p className="text-3xl font-semibold tracking-tight">{value}</p></CardContent></Card>; })}</section>}
    <section className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <Card className="border-border/80 shadow-none"><CardHeader><CardTitle>Onboarding pipeline</CardTitle><p className="text-sm text-muted-foreground">Current distribution across backend-owned stages.</p></CardHeader><CardContent className="space-y-5">{loading ? <LoadingSkeleton variant="list" rows={5} /> : totalStudents === 0 ? <EmptyState title="No students yet" description="Onboarding stages will appear here once students are registered." /> : ONBOARDING_STAGES.map((stage, index) => { const count = stageCount(stage); const width = totalStudents ? `${Math.round((count / totalStudents) * 100)}%` : "0%"; return <div key={stage} className="space-y-2"><div className="flex items-center justify-between gap-3 text-sm"><span className="font-medium">{STAGE_LABELS[stage] ?? stage}</span><span className="tabular-nums text-muted-foreground">{count}</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${stageColors[index % stageColors.length]}`} style={{ width }} /></div></div>; })}</CardContent></Card>
      <Card className="border-border/80 shadow-none"><CardHeader><CardTitle>Trials & engagement</CardTitle><p className="text-sm text-muted-foreground">Live totals from the operations APIs.</p></CardHeader><CardContent className="space-y-4">{loading ? <LoadingSkeleton variant="detail" rows={4} /> : <><div className="grid grid-cols-2 gap-3">{[["Total trials", trialRows.length], ["Active trials", trialRows.filter((trial) => trial.status === "active").length], ["Expired trials", trialRows.filter((trial) => trial.status === "expired").length], ["Study sessions", engagement.data?.totalStudySessions ?? 0]].map(([label, value]) => <div className="rounded-lg border bg-muted/20 p-4" key={String(label)}><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-semibold">{value}</p></div>)}</div><Button className="w-full" render={<Link to="/pipeline" />}><UsersRound className="mr-2 size-4" />Open onboarding pipeline</Button></>}</CardContent></Card>
    </section>
  </div>;
}
