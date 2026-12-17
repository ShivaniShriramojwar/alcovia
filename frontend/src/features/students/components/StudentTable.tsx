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
import { Pagination } from "@/components/shared";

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
                      <Link className="font-medium text-primary underline-offset-4 hover:text-primary/80 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" to={`/students/${student._id}`} aria-label={`View details for ${studentName(student)}`}>{studentName(student)}</Link>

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
      <Pagination currentPage={currentPage} totalPages={totalPages} totalRecords={totalStudents} pageSize={pageSize} recordLabel="students" onPageChange={onPageChange} />
    </div>
  );
}
