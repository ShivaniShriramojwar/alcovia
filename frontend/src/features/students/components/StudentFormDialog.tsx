import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getApiError } from "@/lib/api/client";
import { ONBOARDING_STAGES, type OnboardingStage, type StudentInput, type StudentRecord } from "../types/student.types";

const schema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(80),
  lastName: z.string().trim().min(1, "Last name is required").max(80),
  email: z.union([z.literal(""), z.string().email("Enter a valid email")]),
  phone: z.union([z.literal(""), z.string().trim().regex(/^\d{10}$/, "Mobile number must contain exactly 10 digits")]),
  onboardingStage: z.union([z.literal(""), z.enum(ONBOARDING_STAGES)]),
});
type FormValues = z.infer<typeof schema>;

interface Props {
  mode: "create" | "edit";
  student?: StudentRecord;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: StudentInput) => Promise<unknown>;
  isSubmitting: boolean;
  trigger?: React.ReactNode;
}

export function StudentFormDialog({ mode, student, open, onOpenChange, onSubmit, isSubmitting, trigger }: Props) {
  const { register, handleSubmit, reset, setValue, control, formState: { errors }, setError } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { firstName: "", lastName: "", email: "", phone: "", onboardingStage: "" } });
  const onboardingStage = useWatch({ control, name: "onboardingStage" });
  useEffect(() => { reset({ firstName: student?.firstName ?? "", lastName: student?.lastName ?? "", email: student?.email ?? "", phone: student?.phone ?? "", onboardingStage: student?.onboardingStage ?? "" }); }, [reset, student, open]);
  const submit = async (values: FormValues) => {
    try {
      await onSubmit({ firstName: values.firstName, lastName: values.lastName, ...(values.email ? { email: values.email } : {}), ...(values.phone ? { phone: values.phone } : {}), ...(values.onboardingStage ? { onboardingStage: values.onboardingStage as OnboardingStage } : {}) });
      onOpenChange(false);
    } catch (error) { setError("root", { message: getApiError(error).error.message }); }
  };
  return <Dialog open={open} onOpenChange={onOpenChange}>
    {trigger ? <DialogTrigger render={trigger as React.ReactElement} /> : null}
    <DialogContent>
      <DialogHeader><DialogTitle>{mode === "create" ? "Create student" : "Edit student"}</DialogTitle><DialogDescription>Enter the student information supported by the backend profile.</DialogDescription></DialogHeader>
      <form className="space-y-4" onSubmit={handleSubmit(submit)}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm">First name<Input {...register("firstName")} aria-invalid={Boolean(errors.firstName)} /><span className="text-xs text-destructive">{errors.firstName?.message}</span></label>
          <label className="space-y-1 text-sm">Last name<Input {...register("lastName")} aria-invalid={Boolean(errors.lastName)} /><span className="text-xs text-destructive">{errors.lastName?.message}</span></label>
        </div>
        <label className="block space-y-1 text-sm">Email<Input type="email" {...register("email")} aria-invalid={Boolean(errors.email)} /><span className="text-xs text-destructive">{errors.email?.message}</span></label>
        <label className="block space-y-1 text-sm">Mobile number<Input type="tel" inputMode="numeric" maxLength={10} {...register("phone")} aria-invalid={Boolean(errors.phone)} /><span className="text-xs text-destructive">{errors.phone?.message}</span></label>
        <label className="block space-y-1 text-sm">Onboarding stage<Select value={onboardingStage || null} onValueChange={(value) => setValue("onboardingStage", (value ?? "") as FormValues["onboardingStage"], { shouldValidate: true })}><SelectTrigger className="w-full"><SelectValue placeholder="Not started" /></SelectTrigger><SelectContent>{ONBOARDING_STAGES.map((stage) => <SelectItem key={stage} value={stage}>{stage.replaceAll("_", " ")}</SelectItem>)}</SelectContent></Select></label>
        {errors.root?.message ? <p className="text-sm text-destructive">{errors.root.message}</p> : null}
        <DialogFooter><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save"}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
