import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { useParams } from "react-router-dom";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getApiError } from "@/lib/api/client";
import { useParentLink, useSubmitParentForm } from "../hooks/useOnboarding";

const schema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().email(),
  phone: z.string().trim().regex(/^\d{10}$/, "Mobile number must contain exactly 10 digits"),
  relationship: z.string().trim().min(1).max(40),
});

type Values = z.infer<typeof schema>;

export function ParentOnboardingPage() {
  const { token } = useParams();
  const link = useParentLink(token);
  const submit = useSubmitParentForm(token ?? "");
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { firstName: "", lastName: "", email: "", phone: "", relationship: "" },
  });

  if (!token) return <State title="Invalid invitation" text="The invitation URL is incomplete." />;
  if (link.isLoading) return <div className="mx-auto mt-16 h-80 max-w-lg animate-pulse rounded-xl bg-muted" />;
  if (link.error) return <State title="Invitation unavailable" text={getApiError(link.error).error.message} />;
  if (submit.data) return <State title="Onboarding submitted" text="Your information was accepted and this invitation has been consumed." success />;

  const save = async (values: Values) => {
    try {
      await submit.trigger(values);
    } catch (error) {
      form.setError("root", { message: getApiError(error).error.message });
    }
  };

  return (
    <div className="mx-auto max-w-lg py-12">
      <Card>
        <CardHeader>
          <CardTitle>Parent onboarding</CardTitle>
          <p className="text-sm text-muted-foreground">
            Invitation expires {new Date(link.data!.expiresAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
          </p>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={form.handleSubmit(save)}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input placeholder="First name" {...form.register("firstName")} />
              <Input placeholder="Last name" {...form.register("lastName")} />
            </div>
            <Input type="email" placeholder="Email" {...form.register("email")} />
            <Input placeholder="Phone" {...form.register("phone")} />
            <Input placeholder="Relationship to student" {...form.register("relationship")} />
            {Object.values(form.formState.errors)[0]?.message && (
              <p className="text-sm text-destructive">{Object.values(form.formState.errors)[0]?.message}</p>
            )}
            <Button type="submit" className="w-full" disabled={submit.isMutating}>
              {submit.isMutating ? "Submitting…" : "Submit securely"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function State({ title, text, success = false }: { title: string; text: string; success?: boolean }) {
  return (
    <div className="mx-auto max-w-lg py-16">
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          {success && <CheckCircle2 className="size-12 text-emerald-600" />}
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="text-muted-foreground">{text}</p>
        </CardContent>
      </Card>
    </div>
  );
}
