import type { Pagination, StudentRecord } from "@/features/students/types/student.types";
export interface ParentDto { _id: string; userId: string | null; firstName: string; lastName: string; email: string | null; phone: string | null; createdAt: string; updatedAt: string }
export interface ParentListData { parents: ParentDto[]; pagination: Pagination }
export interface ParentInput { firstName: string; lastName: string; email?: string; phone?: string }
export interface GuardianInput { studentId: string; relationship: string; isPrimary: boolean }
export interface GuardianDto { _id: string; parentId: string; studentId: string; relationship: string; isPrimary: boolean; createdAt: string; updatedAt: string }
export type ParentChildren = StudentRecord[];
export const parentName = (parent: Pick<ParentDto, "firstName" | "lastName">) => `${parent.firstName} ${parent.lastName}`.trim();
