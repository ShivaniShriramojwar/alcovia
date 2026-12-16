import { useEffect, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getApiError } from "@/lib/api/client";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { StudentFilters } from "../components/StudentFilters";
import { StudentFormDialog } from "../components/StudentFormDialog";
import { StudentSearch } from "../components/StudentSearch";
import { StudentTable } from "../components/StudentTable";
import { useCreateStudent, useStudents } from "../hooks/useStudents";
import type { OnboardingStage } from "../types/student.types";

const PAGE_SIZE = 20;
export function StudentsPage() {
  const isAdmin = useAuthStore((state) => state.user?.role === "ADMIN");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState<OnboardingStage | "all">("all");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  useEffect(() => { const timer = window.setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 300); return () => window.clearTimeout(timer); }, [searchInput]);
  const query = { page, limit: PAGE_SIZE, sort: "desc" as const, ...(search ? { search } : {}), ...(stage !== "all" ? { stage } : {}) };
  const { data, error, isLoading, isValidating, mutate } = useStudents(query);
  const create = useCreateStudent();
  const reset = () => { setSearchInput(""); setSearch(""); setStage("all"); setPage(1); };
  return <div className="mx-auto w-full max-w-screen-2xl space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-semibold tracking-tight">Students</h1><p className="mt-1 text-sm text-muted-foreground">Manage students and track their onboarding progress.</p></div><div className="flex gap-2"><Button variant="outline" onClick={() => void mutate()} disabled={isValidating}><RefreshCw className={`mr-2 size-4 ${isValidating ? "animate-spin" : ""}`} />Refresh</Button>{isAdmin ? <Button onClick={() => setCreateOpen(true)}><Plus className="mr-2 size-4" />Create student</Button> : null}</div></div>
    <div className="flex flex-col gap-3 xl:flex-row xl:items-center"><div className="w-full xl:max-w-sm"><StudentSearch value={searchInput} onChange={setSearchInput} /></div><StudentFilters onboardingStage={stage} onStageChange={(value) => { setStage(value); setPage(1); }} onReset={reset} /></div>
    {isLoading && !data ? <div className="space-y-3 rounded-xl border p-4" aria-label="Loading students">{Array.from({ length: 5 }, (_, index) => <div key={index} className="h-12 animate-pulse rounded bg-muted" />)}</div> : error ? <div className="rounded-xl border border-destructive/30 p-6"><p className="font-medium">Unable to load students</p><p className="mt-1 text-sm text-muted-foreground">{getApiError(error).error.message}</p><Button className="mt-4" variant="outline" onClick={() => void mutate()}>Retry</Button></div> : <StudentTable students={data?.students ?? []} currentPage={data?.pagination.page ?? page} totalPages={data?.pagination.pages ?? 0} totalStudents={data?.pagination.total ?? 0} pageSize={data?.pagination.limit ?? PAGE_SIZE} onPageChange={setPage} />}
    {isAdmin ? <StudentFormDialog mode="create" open={createOpen} onOpenChange={setCreateOpen} onSubmit={create.trigger} isSubmitting={create.isMutating} /> : null}
  </div>;
}
