import { useId, type ReactElement, type ReactNode } from "react";
import { cn } from "cn";

type FieldElementProps = {
  id?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

type FormFieldProps = {
  label: string;
  children: ReactElement<FieldElementProps>;
  required?: boolean;
  helperText?: ReactNode;
  error?: ReactNode;
  className?: string;
};

export function FormField({ label, children, required = false, helperText, error, className }: FormFieldProps) {
  const generatedId = useId();
  const fieldId = children.props.id ?? generatedId;
  const describedBy = [helperText ? `${fieldId}-help` : null, error ? `${fieldId}-error` : null].filter(Boolean).join(" ") || undefined;
  const field = {
    ...children,
    props: {
      ...children.props,
      id: fieldId,
      "aria-invalid": Boolean(error),
      "aria-describedby": describedBy,
    },
  } as ReactElement<FieldElementProps>;

  return (
    <div className={cn("space-y-2", className)}>
      <label htmlFor={fieldId} className="block text-sm font-medium">
        {label}{required ? <span className="ml-1 text-destructive" aria-hidden="true">*</span> : null}
      </label>
      {field}
      {helperText ? <p id={`${fieldId}-help`} className="text-xs text-muted-foreground">{helperText}</p> : null}
      {error ? <p id={`${fieldId}-error`} role="alert" className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
