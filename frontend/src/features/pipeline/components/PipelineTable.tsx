import { useMemo, useState } from "react";

import { Search, RotateCcw, Pause, Play } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { PipelineStageBadge } from "./PipelineStageBadge";

import type { PipelineStudent } from "../types/pipeline.types";

import type { OnboardingStage } from "@/features/students/types/student.types";

interface PipelineTableProps {
  students: PipelineStudent[];
  onToggleAutomation: (studentId: string) => void;
}

// Calculate time spent in current stage
function getTimeInStage(date: string): string {
  const startTime = new Date(date).getTime();

  if (Number.isNaN(startTime)) {
    return "Unknown";
  }

  const elapsed = Math.max(0, Date.now() - startTime);

  const totalMinutes = Math.floor(elapsed / (1000 * 60));

  const days = Math.floor(totalMinutes / (24 * 60));

  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);

  const minutes = totalMinutes % 60;

  if (days > 0) {
    return `${days}d ${hours}h`;
  }

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  return `${minutes}m`;
}

export function PipelineTable({
  students,
  onToggleAutomation,
}: PipelineTableProps) {
  // Search state
  const [search, setSearch] = useState("");

  // Selected stage filter
  const [stage, setStage] = useState<OnboardingStage | "all">("all");

  // Filter students
  const filteredStudents = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    return students.filter((student) => {
      // Search by student name, ID, email or CRO
      const matchesSearch =
        !searchTerm ||
        [
          student.name,
          student.id,
          student.email,
          student.assignedCRO.name,
        ].some((value) => value.toLowerCase().includes(searchTerm));

      // Filter by onboarding stage
      const matchesStage = stage === "all" || student.onboardingStage === stage;

      return matchesSearch && matchesStage;
    });
  }, [students, search, stage]);

  // Reset search and filter
  const handleReset = () => {
    setSearch("");
    setStage("all");
  };

  return (
    <div className="space-y-4">
      {/* Heading */}
      <div>
        <h2 className="text-lg font-semibold">Student Onboarding Pipeline</h2>

        <p className="text-sm text-muted-foreground">
          Monitor student progress and manage automation.
        </p>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Search */}
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search student, email or CRO..."
            className="pl-9"
          />
        </div>

        {/* Stage Filter */}
        <Select value={stage} onValueChange={(value) => setStage(value as OnboardingStage | "all")}>
          <SelectTrigger className="w-full sm:w-52"><SelectValue placeholder="All stages" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All stages</SelectItem>
            <SelectItem value="payment_completed">Payment Completed</SelectItem>
            <SelectItem value="parent_form_pending">Parent Form Pending</SelectItem>
            <SelectItem value="app_activation_pending">App Activation</SelectItem>
            <SelectItem value="student_onboarding">Student Onboarding</SelectItem>
            <SelectItem value="active">Active</SelectItem>
          </SelectContent>
        </Select>

        {/* Reset */}
        <Button variant="outline" size="sm" onClick={handleReset}>
          <RotateCcw className="mr-2 size-4" />
          Reset
        </Button>
      </div>

      {/* Pipeline Table */}
      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Current Stage</TableHead>
                <TableHead>Time in Stage</TableHead>
                <TableHead>Assigned CRO</TableHead>
                <TableHead>Reminders</TableHead>
                <TableHead>Automation</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filteredStudents.length > 0 ? (
                filteredStudents.map((student) => (
                  <TableRow key={student.id}>
                    {/* Student */}
                    <TableCell>
                      <div>
                        <p className="font-medium">{student.name}</p>

                        <p className="text-xs text-muted-foreground">
                          {student.id}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          {student.email}
                        </p>
                      </div>
                    </TableCell>

                    {/* Current Stage */}
                    <TableCell>
                      <PipelineStageBadge stage={student.onboardingStage} />
                    </TableCell>

                    {/* Time in Stage */}
                    <TableCell className="whitespace-nowrap">
                      {getTimeInStage(student.currentStageSince)}
                    </TableCell>

                    {/* Assigned CRO */}
                    <TableCell>
                      <div>
                        <p className="font-medium">
                          {student.assignedCRO.name}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          {student.assignedCRO.id}
                        </p>
                      </div>
                    </TableCell>

                    {/* Reminder Count */}
                    <TableCell>
                      <span className="font-medium">
                        {student.reminderCount}
                      </span>
                    </TableCell>

                    {/* Automation Status */}
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          student.automationStatus === "active"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-amber-200 bg-amber-50 text-amber-700"
                        }
                      >
                        {student.automationStatus === "active"
                          ? "Active"
                          : "Paused"}
                      </Badge>
                    </TableCell>

                    {/* Pause / Resume */}
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onToggleAutomation(student.id)}
                      >
                        {student.automationStatus === "active" ? (
                          <>
                            <Pause className="mr-2 size-4" />
                            Pause
                          </>
                        ) : (
                          <>
                            <Play className="mr-2 size-4" />
                            Resume
                          </>
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center">
                    <p className="font-medium">No students found</p>

                    <p className="mt-1 text-sm text-muted-foreground">
                      Try changing your search or stage filter.
                    </p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Table Footer */}
        <div className="border-t px-4 py-3">
          <p className="text-sm text-muted-foreground">
            Showing {filteredStudents.length} of {students.length} students
          </p>
        </div>
      </div>
    </div>
  );
}
