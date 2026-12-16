import type { Role } from "../../shared/constants/roles.js";
import type { PublicUser } from "../users/user.types.js";

export interface AuthenticationContext {
  userId: string;
  role: Role;
  sessionId: string;
}

export interface LoginInput {
  email: string;
  password: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface SessionMetadata {
  ipAddress?: string;
  userAgent?: string;
}

export interface AuthenticationResult {
  accessToken: string;
  refreshToken: string;
  user: PublicUser;
}

export interface AccessTokenClaims {
  sub: string;
  role: Role;
  sid: string;
  type: "access";
}
