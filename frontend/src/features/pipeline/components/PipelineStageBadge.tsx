import { Badge } from "@/components/ui/badge";

import type { OnboardingStage } from "@/features/students/types/student.types";

interface PipelineStageBadgeProps {
  stage: OnboardingStage;
}

const stageConfig: Record<
  OnboardingStage,
  { label: string; className: string }
> = {
  payment_completed: {
    label: "Payment Completed",
    className: "border-blue-200 bg-blue-50 text-blue-700",
  },

  parent_form_pending: {
    label: "Parent Form Pending",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },

  app_activation_pending: {
    label: "App Activation",
    className: "border-violet-200 bg-violet-50 text-violet-700",
  },

  student_onboarding: {
    label: "Student Onboarding",
    className: "border-orange-200 bg-orange-50 text-orange-700",
  },

  active: {
    label: "Active",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
};

export function PipelineStageBadge({ stage }: PipelineStageBadgeProps) {
  const config = stageConfig[stage];

  return (
    <Badge variant="outline" className={config.className}>
      {config.label}
    </Badge>
  );
}
