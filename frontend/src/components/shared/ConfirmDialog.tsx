import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  onConfirm: () => void | Promise<void>;
  isConfirming?: boolean;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
};

export function ConfirmDialog({ open, onOpenChange, title, description, onConfirm, isConfirming = false, confirmLabel = "Confirm", cancelLabel = "Cancel", destructive = false }: ConfirmDialogProps) {
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogHeader><DialogTitle>{title}</DialogTitle>{description ? <DialogDescription>{description}</DialogDescription> : null}</DialogHeader><DialogFooter><DialogClose render={<Button type="button" variant="outline" />}>{cancelLabel}</DialogClose><Button type="button" variant={destructive ? "destructive" : "default"} disabled={isConfirming} onClick={() => void onConfirm()}>{isConfirming ? "Working…" : confirmLabel}</Button></DialogFooter></DialogContent></Dialog>;
}
