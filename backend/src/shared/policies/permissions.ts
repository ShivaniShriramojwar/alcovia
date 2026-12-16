import { ROLE_PERMISSIONS, type Permission, type Role } from "../constants/roles.js";

export const hasPermission = (role: Role, permission: Permission): boolean =>
  ROLE_PERMISSIONS[role].includes(permission);
