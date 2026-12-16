import { useMemo } from "react";

import { Users, FileText, Smartphone, UserCheck } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

import type { PipelineStudent } from "../types/pipeline.types";

interface PipelineSummaryCardsProps {
  students: PipelineStudent[];
}

export function PipelineSummaryCards({ students }: PipelineSummaryCardsProps) {
  // Calculate summary statistics from student records
  const statistics = useMemo(() => {
    const totalStudents = students.length;

    const pendingForms = students.filter(
      (student) => student.onboardingStage === "parent_form_pending",
    ).length;

    const awaitingActivation = students.filter(
      (student) => student.onboardingStage === "app_activation_pending",
    ).length;

    const activeStudents = students.filter(
      (student) => student.onboardingStage === "active",
    ).length;

    return {
      totalStudents,
      pendingForms,
      awaitingActivation,
      activeStudents,
    };
  }, [students]);

  // Define the summary card configurations
  const summaryCards = [
    {
      title: "Total Students",
      value: statistics.totalStudents,
      description: "Registered students",
      icon: Users,
    },
    {
      title: "Pending Forms",
      value: statistics.pendingForms,
      description: "Waiting for parents",
      icon: FileText,
    },
    {
      title: "Awaiting Activation",
      value: statistics.awaitingActivation,
      description: "App installation / first login",
      icon: Smartphone,
    },
    {
      title: "Active Students",
      value: statistics.activeStudents,
      description: "Completed onboarding",
      icon: UserCheck,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {summaryCards.map((item) => {
        const Icon = item.icon;

        return (
          <Card key={item.title} className="shadow-none">
            <CardContent className="flex items-start justify-between gap-3">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">
                  {item.title}
                </p>

                <p className="text-3xl font-semibold tracking-tight">
                  {item.value}
                </p>

                <p className="text-xs text-muted-foreground">
                  {item.description}
                </p>
              </div>

              <div className="rounded-lg bg-muted p-2">
                <Icon className="size-5 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
