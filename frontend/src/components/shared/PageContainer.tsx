import type { ReactNode } from "react";
import { cn } from "cn";

type PageContainerProps = {
  children: ReactNode;
  className?: string;
};

export function PageContainer({ children, className }: PageContainerProps) {
  return (
    <div className={cn("mx-auto flex w-full max-w-screen-2xl flex-col gap-7 p-4 sm:p-6 lg:p-8", className)}>
      {children}
    </div>
  );
}
