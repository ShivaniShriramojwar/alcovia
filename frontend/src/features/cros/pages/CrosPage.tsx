import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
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
  const counts = new Map(workload.data?.map((w) => [w._id, w.studentCount]));
  return (
    <div className="space-y-6">
      <div className="flex justify-between">
        <div>
          <h1 className="text-2xl font-semibold">CROs</h1>
          <p className="text-sm text-muted-foreground">
            Manage CRO accounts and assigned workloads.
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>Create CRO</Button>
      </div>
      {list.isLoading ? (
        <div className="h-40 animate-pulse rounded-xl bg-muted" />
      ) : list.error ? (
        <Card>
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
                  className="flex justify-between rounded-lg border p-3 hover:bg-muted"
                  key={c._id}
                  to={`/cros/${c._id}`}
                >
                  <div>
                    <b>{croDisplayName(c)}</b>
                    <p className="text-sm text-muted-foreground">
                      {c.employeeCode}
                    </p>
                  </div>
                  <div className="text-right">
                    <p>{c.isActive ? "Active" : "Inactive"}</p>
                    <p className="text-sm text-muted-foreground">
                      {counts.get(c._id) ?? 0} students
                    </p>
                  </div>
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
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create CRO account</DialogTitle>
          </DialogHeader>
          <form className="space-y-3" onSubmit={form.handleSubmit(submit)}>
            <Input placeholder="Name" {...form.register("name")} />
            <Input placeholder="Email" {...form.register("email")} />
            <Input
              type="password"
              placeholder="Temporary password (12+ characters)"
              {...form.register("password")}
            />
            <Input
              placeholder="Employee code"
              {...form.register("employeeCode")}
            />
            {Object.values(form.formState.errors)[0]?.message && (
              <p className="text-sm text-destructive">
                {Object.values(form.formState.errors)[0]?.message}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={create.isMutating}>
                {create.isMutating ? "Creating…" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
