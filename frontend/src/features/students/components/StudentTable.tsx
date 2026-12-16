import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { StudentStatusBadge } from "./StudentStatusBadge";

import { croName, studentName, type StudentRecord } from "../types/student.types";

interface StudentTableProps {
  students: StudentRecord[];
  currentPage: number;
  totalPages: number;
  totalStudents: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function StudentTable({
  students,
  currentPage,
  totalPages,
  totalStudents,
  pageSize,
  onPageChange,
}: StudentTableProps) {
  const startIndex = totalStudents === 0 ? 0 : (currentPage - 1) * pageSize + 1;

  const endIndex = Math.min(currentPage * pageSize, totalStudents);

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      {/* Student Table */}
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Onboarding Stage</TableHead>
              <TableHead>Assigned CRO</TableHead>
              <TableHead>Registered</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {students.length > 0 ? (
              students.map((student) => (
                <TableRow key={student._id}>
                  {/* Student Information */}
                  <TableCell>
                    <div>
                      <p className="font-medium">{studentName(student)}</p>

                      <p className="text-xs text-muted-foreground">
                        {student._id}
                      </p>
                    </div>
                  </TableCell>

                  {/* Contact */}
                  <TableCell>
                    <div>
                      <p className="text-sm">{student.email ?? "—"}</p>

                      <p className="text-xs text-muted-foreground">
                        {student.phone ?? "—"}
                      </p>
                    </div>
                  </TableCell>

                  {/* Status */}
                  <TableCell>
                    {student.onboardingStage ? <StudentStatusBadge stage={student.onboardingStage} /> : "Not started"}
                  </TableCell>

                  {/* Assigned CRO */}
                  <TableCell>{croName(student.assignedCroId)}</TableCell>

                  {/* Registration Date */}
                  <TableCell>{formatDate(student.createdAt)}</TableCell>

                  {/* Actions */}
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      render={<Link to={`/students/${student._id}`} />}
                    >
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center">
                  <p className="font-medium">No students found</p>

                  <p className="mt-1 text-sm text-muted-foreground">
                    Try changing your search or filters.
                  </p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col gap-3 border-t px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Showing {startIndex}–{endIndex} of {totalStudents} students
        </p>

        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">
            {totalPages === 0
              ? "No pages"
              : `Page ${currentPage} of ${totalPages}`}
          </span>

          <Button
            variant="outline"
            size="sm"
            disabled={currentPage === 1}
            onClick={() => onPageChange(currentPage - 1)}
          >
            Previous
          </Button>

          <Button
            variant="outline"
            size="sm"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
