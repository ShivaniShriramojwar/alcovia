import useSWR, { mutate } from "swr";
import useSWRMutation from "swr/mutation";
import { studentsApi } from "../api/students.api";
import type { StudentInput, StudentListQuery, StudentUpdateInput } from "../types/student.types";

const STUDENTS_KEY = "/students";
const revalidateStudentLists = () => mutate((key) => typeof key === "string" && key.startsWith(`${STUDENTS_KEY}?`));

export const useStudents = (query: StudentListQuery) => {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([name, value]) => { if (value !== undefined) params.set(name, String(value)); });
  return useSWR(`${STUDENTS_KEY}?${params}`, () => studentsApi.list(query), { keepPreviousData: true });
};
export const useStudent = (studentId?: string) => useSWR(studentId ? `${STUDENTS_KEY}/${studentId}` : null, () => studentsApi.get(studentId as string));
export const useStudentParents = (studentId?: string) => useSWR(studentId ? `${STUDENTS_KEY}/${studentId}/parents` : null, () => studentsApi.parents(studentId as string));
export const useStudentCro = (studentId?: string) => useSWR(studentId ? `${STUDENTS_KEY}/${studentId}/cro` : null, () => studentsApi.assignedCro(studentId as string));
export const useCros = (enabled: boolean) => useSWR(enabled ? "/cros" : null, studentsApi.cros, { revalidateOnFocus: false });
export const useCreateStudent = () => useSWRMutation(STUDENTS_KEY, (_key, { arg }: { arg: StudentInput }) => studentsApi.create(arg), { onSuccess: revalidateStudentLists });
export const useUpdateStudent = (studentId: string) => useSWRMutation(`${STUDENTS_KEY}/${studentId}`, (_key, { arg }: { arg: StudentUpdateInput }) => studentsApi.update(studentId, arg), { onSuccess: async (student) => { await mutate(`${STUDENTS_KEY}/${studentId}`, student, false); await revalidateStudentLists(); } });
export const useAssignCRO = (studentId: string) => useSWRMutation(`${STUDENTS_KEY}/${studentId}/assign-cro`, (_key, { arg }: { arg: string }) => studentsApi.assignCro(studentId, arg), { onSuccess: async () => { await Promise.all([mutate(`${STUDENTS_KEY}/${studentId}`), mutate(`${STUDENTS_KEY}/${studentId}/cro`), revalidateStudentLists()]); } });
