import bcrypt from "bcrypt";

import { env } from "../../config/env.js";
import { ROLES } from "../../shared/constants/roles.js";
import { AppError } from "../../shared/errors/AppError.js";
import type { AuthenticationContext } from "../auth/auth.types.js";
import { UserModel } from "../users/user.model.js";
import { croRepository } from "./cro.repository.js";

const getRaw = async (id: string) => {
  const cro = await croRepository.findRawById(id);
  if (!cro) throw new AppError("CRO was not found", 404, "CRO_NOT_FOUND");
  return cro;
};
const assertAccess = async (auth: AuthenticationContext, id: string) => {
  const cro = await getRaw(id);
  if (auth.role !== ROLES.ADMIN && !cro.userId.equals(auth.userId)) throw new AppError("You do not have access to this CRO", 403, "CRO_ACCESS_DENIED");
  return cro;
};

export const croService = {
  async me(auth: AuthenticationContext) {
    if (auth.role !== ROLES.CRO) throw new AppError("A CRO account is required", 403, "CRO_ACCESS_DENIED");
    const profile = await croRepository.findByUserId(auth.userId);
    if (!profile) throw new AppError("CRO was not found", 404, "CRO_NOT_FOUND");
    return croRepository.findById(profile._id.toString());
  },
  async create(input: { name: string; email: string; password: string; employeeCode: string }) {
    const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_ROUNDS);
    const user = await UserModel.create({ name: input.name, email: input.email.toLowerCase(), passwordHash, role: ROLES.CRO, isActive: true, isEmailVerified: false });
    try { return await croRepository.createProfile(user._id.toString(), input.employeeCode); }
    catch (error) { await croRepository.deleteUser(user._id.toString()); throw error; }
  },
  list: croRepository.list,
  async get(auth: AuthenticationContext, id: string) { await assertAccess(auth, id); return croRepository.findById(id); },
  async update(id: string, changes: Record<string, unknown>) { await getRaw(id); return croRepository.update(id, changes); },
  async setActive(id: string, active: boolean) { await getRaw(id); return croRepository.setActive(id, active); },
  async assignedStudents(auth: AuthenticationContext, id: string) { await assertAccess(auth, id); return croRepository.assignedStudents(id); },
  workload: croRepository.workload,
};
