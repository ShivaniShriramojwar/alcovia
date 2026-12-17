import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { OnboardingStage } from "../types/student.types";

interface StudentFiltersProps {
  onboardingStage: OnboardingStage | "all";
  onStageChange: (value: OnboardingStage | "all") => void;
  onReset: () => void;
}

export function StudentFilters({
  onboardingStage,
  onStageChange,
  onReset,
}: StudentFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Onboarding Stage Filter */}
      <Select
        value={onboardingStage}
        onValueChange={(value) =>
          onStageChange(value as OnboardingStage | "all")
        }
      >
        <SelectTrigger className="w-full sm:w-52">
          <SelectValue placeholder="Onboarding Stage" />
        </SelectTrigger>

        <SelectContent>
          <SelectItem value="all">All Stages</SelectItem>

          <SelectItem value="payment_completed">Payment Completed</SelectItem>

          <SelectItem value="parent_form_pending">
            Parent Form Pending
          </SelectItem>

          <SelectItem value="app_activation_pending">
            App Activation Pending
          </SelectItem>

          <SelectItem value="student_onboarding">Student Onboarding</SelectItem>

          <SelectItem value="active">Active</SelectItem>
        </SelectContent>
      </Select>

      {/* Reset Filters */}
      <Button variant="outline" onClick={onReset} className="h-11 gap-2">
        <RotateCcw className="size-4" />
        Reset
      </Button>
    </div>
  );
}
