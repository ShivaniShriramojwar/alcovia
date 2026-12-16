import { Types, type QueryFilter } from "mongoose";

import { ROLES } from "../../shared/constants/roles.js";
import { AppError } from "../../shared/errors/AppError.js";
import type { AuthenticationContext } from "../auth/auth.types.js";
import { croRepository } from "../cros/cro.repository.js";
import { parentRepository } from "../parents/parent.repository.js";
import { assertCanAccessStudent } from "./student.policy.js";
import { studentRepository } from "./student.repository.js";
import type { OnboardingStage, StudentRecord } from "./student.types.js";

const scopedFilter = async (auth: AuthenticationContext): Promise<QueryFilter<StudentRecord>> => {
  if (auth.role === ROLES.ADMIN) return {};
  if (auth.role === ROLES.STUDENT) return { userId: new Types.ObjectId(auth.userId) };
  if (auth.role === ROLES.CRO) {
    const cro = await croRepository.findByUserId(auth.userId);
    return cro ? { assignedCroId: cro._id } : { _id: { $in: [] } };
  }
  const parent = await parentRepository.findByUserId(auth.userId);
  return parent ? { _id: { $in: await parentRepository.getStudentIdsForParent(parent._id.toString()) } } : { _id: { $in: [] } };
};

export const studentService = {
  async create(input: Parameters<typeof studentRepository.create>[0]) {
    if (input.userId) {
      const user = await studentRepository.findUserById(input.userId);
      if (!user || user.role !== ROLES.STUDENT) throw new AppError("Student user account is invalid", 400, "INVALID_STUDENT_USER");
    }
    return studentRepository.create(input);
  },
  async list(auth: AuthenticationContext, options: { search?: string; stage?: OnboardingStage; page: number; limit: number; sort: 1 | -1 }) {
    const result = await studentRepository.list({ ...options, filter: await scopedFilter(auth) });
    return { students: result.items, pagination: { page: options.page, limit: options.limit, total: result.total, pages: Math.ceil(result.total / options.limit) } };
  },
  async get(auth: AuthenticationContext, id: string) { await assertCanAccessStudent(auth, id); return studentRepository.findDetails(id); },
  async update(id: string, changes: Record<string, unknown>) {
    const updated = await studentRepository.update(id, changes);
    if (!updated) throw new AppError("Student was not found", 404, "STUDENT_NOT_FOUND");
    return updated;
  },
  async parents(auth: AuthenticationContext, id: string) { await assertCanAccessStudent(auth, id); return parentRepository.getParentsForStudent(id); },
  async assignedCro(auth: AuthenticationContext, id: string) {
    const student = await assertCanAccessStudent(auth, id);
    return student.assignedCroId ? croRepository.findById(student.assignedCroId.toString()) : null;
  },
  async assignCro(studentId: string, croId: string, actingUserId: string) {
    const [student, cro] = await Promise.all([studentRepository.findById(studentId), croRepository.findRawById(croId)]);
    if (!student) throw new AppError("Student was not found", 404, "STUDENT_NOT_FOUND");
    if (!cro?.isActive) throw new AppError("Active CRO was not found", 404, "CRO_NOT_FOUND");
    if (student.assignedCroId?.equals(cro._id)) throw new AppError("Student is already assigned to this CRO", 409, "CRO_ALREADY_ASSIGNED");
    return studentRepository.assignCro(studentId, croId, actingUserId);
  },
};
