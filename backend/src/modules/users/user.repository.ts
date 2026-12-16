import { Types } from "mongoose";

import { ROLES, type Role } from "../../shared/constants/roles.js";
import { UserModel } from "./user.model.js";

export const userRepository = {
  list: async (options: { page: number; limit: number; role?: Role; search?: string }) => {
    const filter: Record<string, unknown> = {};
    if (options.role) filter.role = options.role;
    if (options.search) filter.$or = [
      { name: { $regex: options.search, $options: "i" } },
      { email: { $regex: options.search, $options: "i" } },
    ];
    const [users, total] = await Promise.all([
      UserModel.find(filter).sort({ createdAt: -1 }).skip((options.page - 1) * options.limit).limit(options.limit).exec(),
      UserModel.countDocuments(filter).exec(),
    ]);
    return { users, total };
  },
  findById: (id: string) => UserModel.findById(id).exec(),
  update: (id: string, changes: Record<string, unknown>) => UserModel.findByIdAndUpdate(id, { $set: changes }, { returnDocument: "after", runValidators: true }).exec(),
  countActiveAdmins: () => UserModel.countDocuments({ role: ROLES.ADMIN, isActive: true }).exec(),
  deactivateSessions: async (userId: string) => {
    const { RefreshSessionModel } = await import("../auth/refreshSession.model.js");
    await RefreshSessionModel.updateMany({ userId: new Types.ObjectId(userId), revokedAt: null }, { $set: { revokedAt: new Date(), revokeReason: "account-deactivated" } }).exec();
  },
};
