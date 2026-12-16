import type { StudentRecord, UserReference } from "@/features/students/types/student.types";
export interface CroDto { _id:string; userId:string|UserReference; employeeCode:string; isActive:boolean; createdAt:string; updatedAt:string }
export interface CroCreateInput { name:string; email:string; password:string; employeeCode:string }
export interface CroWorkload { _id:string; studentCount:number }
export type AssignedStudents = StudentRecord[];
export const croDisplayName = (cro:CroDto) => typeof cro.userId === "string" ? cro.employeeCode : cro.userId.name;
