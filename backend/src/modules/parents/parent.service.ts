import type { AuthenticationContext } from "../auth/auth.types.js";
import { studentRepository } from "../students/student.repository.js";
import { ROLES } from "../../shared/constants/roles.js";
import { AppError } from "../../shared/errors/AppError.js";
import { parentRepository } from "./parent.repository.js";

const getParent = async (id: string) => {
  const parent = await parentRepository.findById(id);
  if (!parent) throw new AppError("Parent was not found", 404, "PARENT_NOT_FOUND");
  return parent;
};

const assertParentAccess = async (auth: AuthenticationContext, parentId: string) => {
  const parent = await getParent(parentId);
  if (auth.role !== ROLES.ADMIN && !parent.userId?.equals(auth.userId)) {
    throw new AppError("You do not have access to this parent", 403, "PARENT_ACCESS_DENIED");
  }
  return parent;
};

export const parentService = {
  list: parentRepository.list,
  create: parentRepository.create,
  async me(auth: AuthenticationContext) {
    if (auth.role !== ROLES.PARENT) throw new AppError("A parent account is required", 403, "PARENT_ACCESS_DENIED");
    const parent = await parentRepository.findByUserId(auth.userId);
    if (!parent) throw new AppError("Parent profile was not found", 404, "PARENT_NOT_FOUND");
    return parent;
  },
  get: assertParentAccess,
  async update(auth: AuthenticationContext, id: string, changes: Record<string, unknown>) {
    await assertParentAccess(auth, id);
    const updated = await parentRepository.update(id, changes);
    if (!updated) throw new AppError("Parent was not found", 404, "PARENT_NOT_FOUND");
    return updated;
  },
  async getChildren(auth: AuthenticationContext, id: string) {
    await assertParentAccess(auth, id);
    return parentRepository.getChildren(id);
  },
  async associate(parentId: string, studentId: string, relationship: string, isPrimary: boolean) {
    await getParent(parentId);
    if (!(await studentRepository.findById(studentId))) throw new AppError("Student was not found", 404, "STUDENT_NOT_FOUND");
    if (await parentRepository.findGuardian(parentId, studentId)) {
      throw new AppError("This guardian relationship already exists", 409, "GUARDIAN_ALREADY_EXISTS");
    }
    return parentRepository.createGuardian(parentId, studentId, relationship, isPrimary);
  },
  async removeAssociation(parentId: string, studentId: string) {
    const removed = await parentRepository.removeGuardian(parentId, studentId);
    if (!removed) throw new AppError("Guardian relationship was not found", 404, "GUARDIAN_NOT_FOUND");
  },
};
