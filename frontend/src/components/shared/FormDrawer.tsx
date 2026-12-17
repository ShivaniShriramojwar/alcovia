import type { FormEvent, ReactNode } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type FormDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
  isSubmitting?: boolean;
  submitLabel?: string;
  cancelLabel?: string;
  footer?: ReactNode;
  className?: string;
};

export function FormDrawer({ open, onOpenChange, title, description, children, onSubmit, isSubmitting = false, submitLabel = "Save", cancelLabel = "Cancel", footer, className }: FormDrawerProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("top-0 right-0 left-auto h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 gap-0 rounded-none p-0 data-open:animate-in data-open:slide-in-from-right data-closed:animate-out data-closed:slide-out-to-right sm:max-w-[32rem]", className)}>
        <div className="flex min-h-0 h-full flex-col">
          <DialogHeader className="shrink-0 border-b px-6 py-5 pr-14">
            <DialogTitle>{title}</DialogTitle>
            {description ? <DialogDescription>{description}</DialogDescription> : null}
          </DialogHeader>
          {onSubmit ? (
            <form className="flex min-h-0 flex-1 flex-col" onSubmit={(event) => void onSubmit(event)}>
              <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">{children}</div>
              <div className="mt-0 flex shrink-0 flex-col-reverse gap-2 border-t bg-muted/50 px-6 py-4 sm:flex-row sm:justify-end">
                {footer ?? <><DialogClose render={<Button type="button" variant="outline" />}>{cancelLabel}</DialogClose><Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving…" : submitLabel}</Button></>}
              </div>
            </form>
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">{children}</div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
