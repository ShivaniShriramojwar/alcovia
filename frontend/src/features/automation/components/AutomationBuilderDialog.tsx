import { useEffect } from "react";
import { Controller, useFieldArray, useForm, type Control, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FormDrawer, FormField } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getApiError } from "@/lib/api/client";
import { CONDITION_FIELDS, CONDITION_OPERATORS, TRIGGERS, type AutomationAction, type AutomationDefinition, type AutomationInput } from "../types/automation.types";

const ACTION_TYPES = ["SEND_NOTIFICATION", "SCHEDULE_REMINDER", "CANCEL_REMINDER", "ESCALATE_TO_CRO", "UPDATE_EXECUTION_STATE", "COMPLETE_AUTOMATION", "PAUSE_AUTOMATION"] as const;
const CHANNELS = ["EMAIL", "SMS", "WHATSAPP", "IN_APP"] as const;
const numeric = z.coerce.number().finite();
const schema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  description: z.string().max(500),
  trigger: z.enum(TRIGGERS),
  logic: z.enum(["AND", "OR"]),
  conditions: z.array(z.object({ field: z.enum(CONDITION_FIELDS), operator: z.enum(CONDITION_OPERATORS), value: z.string().min(1, "Value is required") })).max(20),
  actions: z.array(z.object({ type: z.enum(ACTION_TYPES), templateKey: z.string(), channel: z.enum(CHANNELS), fallbackChannel: z.string(), maxReminders: z.string(), state: z.string() })).min(1, "Add at least one action").max(20),
  intervalHours: numeric.positive(), maxReminders: numeric.int().positive().max(20), quietStartHour: numeric.int().min(0).max(23), quietEndHour: numeric.int().min(0).max(23),
});
type Values = z.input<typeof schema>;
type Output = z.output<typeof schema>;
const defaults: Values = { name: "", description: "", trigger: "PAYMENT_COMPLETED", logic: "AND", conditions: [], actions: [{ type: "SEND_NOTIFICATION", templateKey: "", channel: "EMAIL", fallbackChannel: "", maxReminders: "", state: "" }], intervalHours: 4, maxReminders: 3, quietStartHour: 20, quietEndHour: 8 };
const toValues = (a: AutomationDefinition): Values => ({ name: a.name, description: a.description, trigger: a.trigger, logic: a.rule.logic, conditions: a.rule.conditions.map((c) => ({ ...c, value: String(c.value) })), actions: a.actions.map((action) => ({ type: action.type, templateKey: "templateKey" in action ? action.templateKey : "", channel: "channel" in action ? action.channel : "EMAIL", fallbackChannel: "fallbackChannel" in action && action.fallbackChannel ? action.fallbackChannel : "", maxReminders: "maxReminders" in action && action.maxReminders ? String(action.maxReminders) : "", state: "state" in action ? action.state : "" })), ...a.schedule });
const buildAction = (a: Output["actions"][number]): AutomationAction => { if (a.type === "SEND_NOTIFICATION") return { type: a.type, templateKey: a.templateKey, channel: a.channel, ...(a.fallbackChannel ? { fallbackChannel: a.fallbackChannel as (typeof CHANNELS)[number] } : {}) }; if (a.type === "SCHEDULE_REMINDER") return { type: a.type, ...(a.maxReminders ? { maxReminders: Number(a.maxReminders) } : {}) }; if (a.type === "ESCALATE_TO_CRO") return { type: a.type, templateKey: a.templateKey }; if (a.type === "UPDATE_EXECUTION_STATE") return { type: a.type, state: a.state }; return { type: a.type }; };

function Choice({ control, name, values, label }: { control: Control<Values>; name: FieldPath<Values>; values: readonly string[]; label: string }) {
  return <Controller control={control} name={name} render={({ field }) => <Select value={String(field.value ?? "")} onValueChange={field.onChange}><SelectTrigger className="w-full"><SelectValue placeholder={label} /></SelectTrigger><SelectContent>{values.map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select>} />;
}

export function AutomationBuilderDialog({ open, onOpenChange, automation, onSave, saving }: { open: boolean; onOpenChange: (v: boolean) => void; automation?: AutomationDefinition; onSave: (v: AutomationInput) => Promise<unknown>; saving: boolean }) {
  const form = useForm<Values, unknown, Output>({ resolver: zodResolver(schema), defaultValues: defaults });
  const conditions = useFieldArray({ control: form.control, name: "conditions" });
  const actions = useFieldArray({ control: form.control, name: "actions" });
  useEffect(() => { if (open) form.reset(automation ? toValues(automation) : defaults); }, [open, automation, form]);
  const close = () => { if (!form.formState.isDirty || window.confirm("Discard unsaved automation changes?")) onOpenChange(false); };
  const save = async (v: Output) => { try { await onSave({ name: v.name, description: v.description, trigger: v.trigger, rule: { logic: v.logic, conditions: v.conditions.map((c) => ({ ...c, value: ["LESS_THAN", "GREATER_THAN", "OLDER_THAN_HOURS", "WITHIN_HOURS"].includes(c.operator) ? Number(c.value) : c.value })) }, actions: v.actions.map(buildAction), schedule: { intervalHours: v.intervalHours, maxReminders: v.maxReminders, timezone: "Asia/Kolkata", quietStartHour: v.quietStartHour, quietEndHour: v.quietEndHour } }); form.reset(v); onOpenChange(false); } catch (error) { form.setError("root", { message: getApiError(error).error.message }); } };
  return <FormDrawer open={open} onOpenChange={(value) => value ? onOpenChange(true) : close()} title={automation ? `Edit automation v${automation.version}` : "Create automation draft"} description="Define a business trigger, conditions, actions and reminder policy." onSubmit={form.handleSubmit(save)} isSubmitting={saving} submitLabel="Save draft">
    <div className="space-y-6">
      <section className="space-y-3"><h3 className="font-semibold">Basic information</h3><FormField label="Name" required error={form.formState.errors.name?.message}><Input placeholder="Automation name" {...form.register("name")} /></FormField><FormField label="Description" error={form.formState.errors.description?.message}><textarea className="min-h-20 w-full rounded-md border bg-background p-3 text-sm" placeholder="What should this automation do?" {...form.register("description")} /></FormField></section>
      <section className="space-y-3"><h3 className="font-semibold">Trigger</h3><FormField label="Business event" required><Choice control={form.control} name="trigger" values={TRIGGERS} label="Select trigger" /></FormField><p className="text-xs text-muted-foreground">The automation runs only when this backend event occurs.</p></section>
      <section className="space-y-3"><div className="flex items-center justify-between"><h3 className="font-semibold">Conditions</h3><div className="flex items-center gap-2"><Choice control={form.control} name="logic" values={["AND", "OR"]} label="Logic" /><Button type="button" size="sm" variant="outline" onClick={() => conditions.append({ field: "onboardingStage", operator: "EQUALS", value: "" })}>Add condition</Button></div></div>{conditions.fields.map((field, index) => <div className="grid gap-2 rounded-md border p-3 sm:grid-cols-[1fr_1fr_1fr_auto]" key={field.id}><Choice control={form.control} name={`conditions.${index}.field`} values={CONDITION_FIELDS} label="Field" /><Choice control={form.control} name={`conditions.${index}.operator`} values={CONDITION_OPERATORS} label="Operator" /><Input {...form.register(`conditions.${index}.value`)} placeholder="Expected value" /><Button type="button" variant="outline" onClick={() => conditions.remove(index)}>Remove</Button></div>)}</section>
      <section className="space-y-3"><div className="flex items-center justify-between"><h3 className="font-semibold">Actions</h3><Button type="button" size="sm" variant="outline" onClick={() => actions.append({ type: "SEND_NOTIFICATION", templateKey: "", channel: "EMAIL", fallbackChannel: "", maxReminders: "", state: "" })}>Add action</Button></div>{actions.fields.map((field, index) => <div className="grid gap-3 rounded-md border p-3 sm:grid-cols-2" key={field.id}><Choice control={form.control} name={`actions.${index}.type`} values={ACTION_TYPES} label="Action type" /><Input placeholder="Template key (when required)" {...form.register(`actions.${index}.templateKey`)} /><Choice control={form.control} name={`actions.${index}.channel`} values={CHANNELS} label="Channel" /><Input placeholder="Fallback channel (optional)" {...form.register(`actions.${index}.fallbackChannel`)} /><Input placeholder="Max reminders (optional)" {...form.register(`actions.${index}.maxReminders`)} /><Input placeholder="Execution state (when required)" {...form.register(`actions.${index}.state`)} /><Button type="button" variant="outline" onClick={() => actions.remove(index)}>Remove action</Button></div>)}</section>
      <section className="space-y-3"><h3 className="font-semibold">Reminder configuration</h3><div className="grid gap-3 sm:grid-cols-2"><FormField label="Interval (hours)"><Input type="number" {...form.register("intervalHours")} /></FormField><FormField label="Maximum reminders"><Input type="number" {...form.register("maxReminders")} /></FormField><FormField label="Quiet hours start"><Input type="number" min="0" max="23" {...form.register("quietStartHour")} /></FormField><FormField label="Quiet hours end"><Input type="number" min="0" max="23" {...form.register("quietEndHour")} /></FormField></div><p className="text-xs text-muted-foreground">Timezone: Asia/Kolkata. Quiet hours defer reminder delivery; they do not change the configured trigger.</p></section>
      {form.formState.errors.root?.message ? <p role="alert" className="text-sm text-destructive">{form.formState.errors.root.message}</p> : null}
    </div>
  </FormDrawer>;
}
