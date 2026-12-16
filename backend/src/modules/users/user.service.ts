import { ROLES, type Role } from "../../shared/constants/roles.js";
import { AppError } from "../../shared/errors/AppError.js";
import { userRepository } from "./user.repository.js";

const getUser = async (id: string) => {
  const user = await userRepository.findById(id);
  if (!user) throw new AppError("User was not found", 404, "USER_NOT_FOUND");
  return user;
};
const protectLastAdmin = async (id: string, removingAdminAccess: boolean) => {
  if (!removingAdminAccess) return;
  const user = await getUser(id);
  if (user.role === ROLES.ADMIN && user.isActive && await userRepository.countActiveAdmins() <= 1) {
    throw new AppError("The last active administrator cannot be changed", 409, "LAST_ACTIVE_ADMIN");
  }
};

export const userService = {
  async list(options: { page: number; limit: number; role?: Role; search?: string }) {
    const result = await userRepository.list(options);
    return { users: result.users, pagination: { page: options.page, limit: options.limit, total: result.total, pages: Math.ceil(result.total / options.limit) } };
  },
  get: getUser,
  async update(id: string, changes: Record<string, unknown>) { await getUser(id); return userRepository.update(id, changes); },
  async setActive(id: string, isActive: boolean) {
    await protectLastAdmin(id, !isActive);
    const user = await userRepository.update(id, { isActive });
    if (!user) throw new AppError("User was not found", 404, "USER_NOT_FOUND");
    if (!isActive) await userRepository.deactivateSessions(id);
    return user;
  },
  async setRole(id: string, role: Role) {
    const current = await getUser(id);
    await protectLastAdmin(id, current.role === ROLES.ADMIN && role !== ROLES.ADMIN);
    return userRepository.update(id, { role });
  },
};
