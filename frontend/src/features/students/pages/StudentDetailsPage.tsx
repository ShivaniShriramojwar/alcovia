import { useState } from "react";
import { ArrowLeft, Mail, Phone, RefreshCw, UserRound } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { getApiError } from "@/lib/api/client";
import { StudentNotificationHistory } from "@/features/notifications/components/StudentNotificationHistory";
import { EngagementSummaryPanel } from "@/features/engagement/components/EngagementSummaryPanel";
import { StudentFormDialog } from "../components/StudentFormDialog";
import { StudentStatusBadge } from "../components/StudentStatusBadge";
import { useAssignCRO, useCros, useStudent, useStudentCro, useStudentParents, useUpdateStudent } from "../hooks/useStudents";
import { croId, studentName, type CroProfile } from "../types/student.types";

const formatDateTime = (date: string) => new Date(date).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const profileName = (cro: CroProfile | null | undefined) => !cro ? "Unassigned" : typeof cro.userId === "string" ? cro.employeeCode : cro.userId.name;

export function StudentDetailsPage() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const isAdmin = useAuthStore((state) => state.user?.role === "ADMIN");
  const [editOpen, setEditOpen] = useState(false);
  const [selectedCroId, setSelectedCroId] = useState<string | null>(null);
  const studentQuery = useStudent(studentId);
  const parentsQuery = useStudentParents(studentId);
  const croQuery = useStudentCro(studentId);
  const crosQuery = useCros(isAdmin);
  const update = useUpdateStudent(studentId ?? "");
  const assignment = useAssignCRO(studentId ?? "");
  const student = studentQuery.data;
  const currentCroId = student ? croId(student.assignedCroId) : null;
  const refresh = () => Promise.all([studentQuery.mutate(), parentsQuery.mutate(), croQuery.mutate()]);

  if (studentQuery.isLoading) return <div className="space-y-4" aria-label="Loading student"><div className="h-9 w-72 animate-pulse rounded bg-muted" /><div className="grid gap-6 lg:grid-cols-2"><div className="h-64 animate-pulse rounded-xl bg-muted" /><div className="h-64 animate-pulse rounded-xl bg-muted" /></div></div>;
  if (studentQuery.error || !student) return <div className="space-y-4"><h1 className="text-2xl font-semibold">Unable to load student</h1><p className="text-sm text-muted-foreground">{studentQuery.error ? getApiError(studentQuery.error).error.message : "Student not found"}</p><div className="flex gap-2"><Button variant="outline" onClick={() => navigate("/students")}><ArrowLeft className="mr-2 size-4" />Back to Students</Button><Button onClick={() => void studentQuery.mutate()}>Retry</Button></div></div>;

  return <div className="mx-auto w-full max-w-screen-2xl space-y-6">
    <Button variant="ghost" className="-ml-3" onClick={() => navigate("/students")}><ArrowLeft className="mr-2 size-4" />Back to Students</Button>
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold tracking-tight">{studentName(student)}</h1>{student.onboardingStage ? <StudentStatusBadge stage={student.onboardingStage} /> : <Badge variant="outline">Not started</Badge>}</div><p className="mt-1 text-sm text-muted-foreground">{student._id} · Student Profile</p></div><div className="flex gap-2"><Button variant="outline" onClick={() => void refresh()}><RefreshCw className="mr-2 size-4" />Refresh</Button>{isAdmin ? <Button onClick={() => setEditOpen(true)}>Edit student</Button> : null}</div></div>
    <section className="grid gap-6 lg:grid-cols-2">
      <Card className="shadow-none"><CardHeader><CardTitle className="flex items-center gap-2"><UserRound className="size-5" />Student Information</CardTitle></CardHeader><CardContent className="space-y-4"><div><p className="text-xs text-muted-foreground">Full Name</p><p className="font-medium">{studentName(student)}</p></div><div><p className="text-xs text-muted-foreground">Student ID</p><p className="break-all font-medium">{student._id}</p></div><div className="flex items-center gap-2"><Mail className="size-4 text-muted-foreground" /><span className="text-sm">{student.email ?? "Not provided"}</span></div><div className="flex items-center gap-2"><Phone className="size-4 text-muted-foreground" /><span className="text-sm">{student.phone ?? "Not provided"}</span></div><p className="text-xs text-muted-foreground">Created {formatDateTime(student.createdAt)} · Updated {formatDateTime(student.updatedAt)}</p></CardContent></Card>
      <Card className="shadow-none"><CardHeader><CardTitle>Parent Information</CardTitle></CardHeader><CardContent>{parentsQuery.isLoading ? <div className="h-20 animate-pulse rounded bg-muted" /> : parentsQuery.error ? <div><p className="text-sm text-destructive">{getApiError(parentsQuery.error).error.message}</p><Button className="mt-3" size="sm" variant="outline" onClick={() => void parentsQuery.mutate()}>Retry</Button></div> : parentsQuery.data?.length ? <div className="space-y-4">{parentsQuery.data.map((parent) => <div key={parent._id} className="rounded-lg border p-3"><p className="font-medium">{parent.firstName} {parent.lastName}</p><p className="text-sm text-muted-foreground">{parent.email ?? "No email"} · {parent.phone ?? "No phone"}</p></div>)}</div> : <p className="text-sm text-muted-foreground">No parent relationship is registered.</p>}</CardContent></Card>
    </section>
    <section className="grid gap-6 lg:grid-cols-2">
      <Card className="shadow-none"><CardHeader><CardTitle className="text-base">Current Onboarding Stage</CardTitle></CardHeader><CardContent>{student.onboardingStage ? <StudentStatusBadge stage={student.onboardingStage} /> : <p className="text-sm text-muted-foreground">Onboarding has not started.</p>}</CardContent></Card>
      <Card className="shadow-none"><CardHeader><CardTitle className="text-base">Assigned CRO</CardTitle></CardHeader><CardContent className="space-y-4">{croQuery.isLoading ? <div className="h-10 animate-pulse rounded bg-muted" /> : croQuery.error ? <p className="text-sm text-destructive">{getApiError(croQuery.error).error.message}</p> : <div><p className="font-medium">{profileName(croQuery.data)}</p>{croQuery.data ? <p className="text-sm text-muted-foreground">{croQuery.data.employeeCode}</p> : null}</div>}{isAdmin ? <div className="flex flex-col gap-2 sm:flex-row"><Select value={selectedCroId ?? currentCroId} onValueChange={setSelectedCroId}><SelectTrigger className="w-full"><SelectValue placeholder="Choose an active CRO" /></SelectTrigger><SelectContent>{crosQuery.data?.filter((cro) => cro.isActive).map((cro) => <SelectItem key={cro._id} value={cro._id}>{profileName(cro)} ({cro.employeeCode})</SelectItem>)}</SelectContent></Select><Button disabled={!selectedCroId || selectedCroId === currentCroId || assignment.isMutating} onClick={() => selectedCroId && void assignment.trigger(selectedCroId)}>{assignment.isMutating ? "Assigning…" : currentCroId ? "Reassign" : "Assign"}</Button></div> : null}{assignment.error ? <p className="text-sm text-destructive">{getApiError(assignment.error).error.message}</p> : null}{crosQuery.error ? <p className="text-sm text-destructive">{getApiError(crosQuery.error).error.message}</p> : null}</CardContent></Card>
    </section>
    <Card className="shadow-none"><CardHeader><CardTitle>Assignment History</CardTitle><p className="text-sm text-muted-foreground">Recorded CRO assignments returned with this student profile.</p></CardHeader><CardContent><div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>CRO ID</TableHead><TableHead>Assigned</TableHead><TableHead>Ended</TableHead><TableHead>Assigned by</TableHead></TableRow></TableHeader><TableBody>{student.assignmentHistory.length ? [...student.assignmentHistory].reverse().map((entry) => <TableRow key={`${entry.croId}-${entry.assignedAt}`}><TableCell>{entry.croId}</TableCell><TableCell>{formatDateTime(entry.assignedAt)}</TableCell><TableCell>{entry.endedAt ? formatDateTime(entry.endedAt) : "Current"}</TableCell><TableCell>{entry.assignedByUserId}</TableCell></TableRow>) : <TableRow><TableCell colSpan={4} className="h-24 text-center">No assignment history.</TableCell></TableRow>}</TableBody></Table></div></CardContent></Card>
    <StudentNotificationHistory studentId={student._id} />
    <EngagementSummaryPanel studentId={student._id} />
    {isAdmin ? <StudentFormDialog mode="edit" student={student} open={editOpen} onOpenChange={setEditOpen} onSubmit={update.trigger} isSubmitting={update.isMutating} /> : null}
  </div>;
}
