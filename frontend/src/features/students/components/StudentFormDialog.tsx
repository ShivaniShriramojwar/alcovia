import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { FormDrawer, FormField } from "@/components/shared";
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

export function StudentFormDialog({ mode, student, open, onOpenChange, onSubmit, isSubmitting }: Props) {
  const { register, handleSubmit, reset, setValue, control, formState: { errors }, setError } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { firstName: "", lastName: "", email: "", phone: "", onboardingStage: "" } });
  const onboardingStage = useWatch({ control, name: "onboardingStage" });
  useEffect(() => { reset({ firstName: student?.firstName ?? "", lastName: student?.lastName ?? "", email: student?.email ?? "", phone: student?.phone ?? "", onboardingStage: student?.onboardingStage ?? "" }); }, [reset, student, open]);
  const submit = async (values: FormValues) => {
    try {
      await onSubmit({ firstName: values.firstName, lastName: values.lastName, ...(values.email ? { email: values.email } : {}), ...(values.phone ? { phone: values.phone } : {}), ...(values.onboardingStage ? { onboardingStage: values.onboardingStage as OnboardingStage } : {}) });
      onOpenChange(false);
    } catch (error) { setError("root", { message: getApiError(error).error.message }); }
  };
  return <FormDrawer open={open} onOpenChange={onOpenChange} title={mode === "create" ? "Create student" : "Edit student"} description="Enter the student information supported by the backend profile." onSubmit={handleSubmit(submit)} isSubmitting={isSubmitting} submitLabel={mode === "create" ? "Create student" : "Save changes"}>
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="First name" required error={errors.firstName?.message}><Input {...register("firstName")} /></FormField>
        <FormField label="Last name" required error={errors.lastName?.message}><Input {...register("lastName")} /></FormField>
      </div>
      <FormField label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" {...register("email")} /></FormField>
      <FormField label="Mobile number" error={errors.phone?.message}><Input type="tel" inputMode="numeric" maxLength={10} {...register("phone")} /></FormField>
      <FormField label="Onboarding stage" error={errors.onboardingStage?.message}><Select value={onboardingStage || null} onValueChange={(value) => setValue("onboardingStage", (value ?? "") as FormValues["onboardingStage"], { shouldValidate: true })}><SelectTrigger className="w-full"><SelectValue placeholder="Not started" /></SelectTrigger><SelectContent>{ONBOARDING_STAGES.map((stage) => <SelectItem key={stage} value={stage}>{stage.replaceAll("_", " ")}</SelectItem>)}</SelectContent></Select></FormField>
      {errors.root?.message ? <p role="alert" className="text-sm text-destructive">{errors.root.message}</p> : null}
    </div>
  </FormDrawer>;
}
