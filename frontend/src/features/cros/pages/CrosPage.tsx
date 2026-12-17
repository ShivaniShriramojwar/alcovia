import { UserRound } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FormDrawer, FormField } from "@/components/shared";
import { getApiError } from "@/lib/api/client";
import { useCreateCro, useCros, useCroWorkload } from "../hooks/useCros";
import { croDisplayName } from "../types/cro.types";
const schema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(12).max(128),
  employeeCode: z.string().min(2).max(30),
});
type Values = z.infer<typeof schema>;
export function CrosPage() {
  const list = useCros();
  const workload = useCroWorkload();
  const create = useCreateCro();
  const [open, setOpen] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", password: "", employeeCode: "" },
  });
  const submit = async (v: Values) => {
    try {
      await create.trigger(v);
      form.reset();
      setOpen(false);
    } catch (e) {
      form.setError("root", { message: getApiError(e).error.message });
    }
  };
  const closeDrawer = (nextOpen: boolean) => {
    if (!nextOpen && form.formState.isDirty && !window.confirm("Discard unsaved CRO details?")) return;
    setOpen(nextOpen);
    if (!nextOpen) form.clearErrors();
  };
  const counts = new Map(workload.data?.map((w) => [w._id, w.studentCount]));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-primary">People</p>
          <h1 className="text-3xl font-semibold tracking-tight">CROs</h1>
          <p className="text-sm text-muted-foreground">
            Manage CRO accounts and assigned workloads.
          </p>
        </div>
        <Button onClick={() => setOpen(true)}><UserRound className="mr-2 size-4" />Create CRO</Button>
      </div>
      {list.isLoading ? (
        <div className="h-56 animate-pulse rounded-xl bg-muted" />
      ) : list.error ? (
        <Card className="border-border/80 shadow-none">
          <CardContent className="p-6">
            {getApiError(list.error).error.message}
            <Button onClick={() => void list.mutate()}>Retry</Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>CRO accounts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {list.data?.length ? (
              list.data.map((c) => (
                <Link
                  className="group flex items-center justify-between rounded-lg border p-4 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={`View details for ${croDisplayName(c)}`}
                  key={c._id}
                  to={`/cros/${c._id}`}
                >
                  <div>
                    <b className="text-primary underline-offset-4 group-hover:text-primary/80 group-hover:underline">{croDisplayName(c)}</b>
                    <p className="text-sm text-muted-foreground">
                      {c.employeeCode}
                    </p>
                  </div>
                  <div className="text-right">
                    <p>{c.isActive ? "Active" : "Inactive"}</p>
                    <p className="text-sm text-muted-foreground">
                      {counts.get(c._id) ?? 0} students
                    </p></div><span className="text-sm font-medium text-primary">View details →</span>
                </Link>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No CRO accounts.</p>
            )}
            {workload.error && (
              <p className="text-sm text-destructive">
                Workload unavailable:{" "}
                {getApiError(workload.error).error.message}
              </p>
            )}
          </CardContent>
        </Card>
      )}
      <FormDrawer
        open={open}
        onOpenChange={closeDrawer}
        title="Create CRO account"
        description="Create a CRO account and assign its employee code."
        onSubmit={form.handleSubmit(submit)}
        isSubmitting={create.isMutating}
        submitLabel="Create CRO"
        cancelLabel="Cancel"
      >
        <div className="space-y-5">
          <FormField label="Name" required error={form.formState.errors.name?.message}>
            <Input placeholder="Full name" {...form.register("name")} />
          </FormField>
          <FormField label="Email" required error={form.formState.errors.email?.message}>
            <Input type="email" autoComplete="email" placeholder="name@example.com" {...form.register("email")} />
          </FormField>
          <FormField label="Temporary password" required helperText="Use at least 12 characters." error={form.formState.errors.password?.message}>
            <Input type="password" autoComplete="new-password" placeholder="Temporary password" {...form.register("password")} />
          </FormField>
          <FormField label="Employee code" required error={form.formState.errors.employeeCode?.message}>
            <Input placeholder="Employee code" {...form.register("employeeCode")} />
          </FormField>
          {form.formState.errors.root?.message ? <p role="alert" className="text-sm text-destructive">{form.formState.errors.root.message}</p> : null}
        </div>
      </FormDrawer>
    </div>
  );
}
