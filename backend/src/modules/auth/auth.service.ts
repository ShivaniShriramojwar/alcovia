import { createHash, randomBytes, randomUUID } from "node:crypto";

import bcrypt from "bcrypt";
import jsonwebtoken from "jsonwebtoken";
import { z } from "zod";

import { env } from "../../config/env.js";
import { ROLES } from "../../shared/constants/roles.js";
import { AppError } from "../../shared/errors/AppError.js";
import type { PublicUser, UserRecord } from "../users/user.types.js";
import { authRepository } from "./auth.repository.js";
import type {
  AccessTokenClaims,
  AuthenticationResult,
  LoginInput,
  SessionMetadata,
} from "./auth.types.js";

const accessTokenSchema = z.object({
  sub: z.string().min(1),
  role: z.enum([ROLES.ADMIN, ROLES.CRO, ROLES.PARENT, ROLES.STUDENT]),
  sid: z.string().min(1),
  type: z.literal("access"),
});

const normalizeEmail = (email: string): string => email.trim().toLowerCase();
const hashRefreshToken = (token: string): string => createHash("sha256").update(token).digest("hex");
const createRefreshToken = (): string => randomBytes(48).toString("base64url");
const refreshExpiration = (): Date =>
  new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1_000);

const toPublicUser = (user: Pick<UserRecord, "_id" | "name" | "email" | "role" | "isActive" | "isEmailVerified" | "lastLoginAt">): PublicUser => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  isEmailVerified: user.isEmailVerified,
  lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
});

const signAccessToken = (claims: AccessTokenClaims): string =>
  jsonwebtoken.sign(claims, env.JWT_ACCESS_SECRET, {
    algorithm: "HS256",
    expiresIn: env.JWT_ACCESS_TTL_SECONDS,
    issuer: "alcovia-api",
    audience: "alcovia-client",
  });

const createSessionTokens = async (
  user: Pick<UserRecord, "_id" | "role">,
  familyId: string,
  metadata: SessionMetadata,
): Promise<{ accessToken: string; refreshToken: string; sessionId: string }> => {
  const refreshToken = createRefreshToken();
  const session = await authRepository.createSession({
    userId: user._id.toString(),
    familyId,
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt: refreshExpiration(),
    ...(metadata.ipAddress === undefined ? {} : { createdByIp: metadata.ipAddress }),
    ...(metadata.userAgent === undefined ? {} : { userAgent: metadata.userAgent }),
  });
  const sessionId = session._id.toString();
  return {
    refreshToken,
    sessionId,
    accessToken: signAccessToken({ sub: user._id.toString(), role: user.role, sid: sessionId, type: "access" }),
  };
};

export const authService = {
  async login(input: LoginInput): Promise<AuthenticationResult> {
    const user = await authRepository.findUserByEmailWithPassword(normalizeEmail(input.email));
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new AppError("Email or password is incorrect", 401, "INVALID_CREDENTIALS");
    }
    if (!user.isActive) {
      throw new AppError("This account is inactive", 403, "ACCOUNT_INACTIVE");
    }

    const tokens = await createSessionTokens(user, randomUUID(), {
      ...(input.ipAddress === undefined ? {} : { ipAddress: input.ipAddress }),
      ...(input.userAgent === undefined ? {} : { userAgent: input.userAgent }),
    });
    const lastLoginAt = new Date();
    await authRepository.updateLastLogin(user._id.toString(), lastLoginAt);
    user.lastLoginAt = lastLoginAt;
    return { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, user: toPublicUser(user) };
  },

  async refresh(refreshToken: string, metadata: SessionMetadata): Promise<AuthenticationResult> {
    const now = new Date();
    const session = await authRepository.findSessionByTokenHash(hashRefreshToken(refreshToken));
    if (!session) throw new AppError("Refresh session is invalid", 401, "INVALID_REFRESH_TOKEN");

    if (session.revokedAt) {
      await authRepository.revokeTokenFamily(session.familyId, "refresh-token-reuse", now);
      throw new AppError("Refresh token reuse was detected", 401, "REFRESH_TOKEN_REUSED");
    }
    if (session.expiresAt <= now) {
      await authRepository.revokeSessionByTokenHash(hashRefreshToken(refreshToken), "expired", now);
      throw new AppError("Refresh session has expired", 401, "REFRESH_TOKEN_EXPIRED");
    }

    const claimed = await authRepository.claimSessionForRotation(session._id.toString(), now);
    if (!claimed) {
      await authRepository.revokeTokenFamily(session.familyId, "concurrent-refresh-reuse", now);
      throw new AppError("Refresh token reuse was detected", 401, "REFRESH_TOKEN_REUSED");
    }

    const user = await authRepository.findUserById(session.userId.toString());
    if (!user?.isActive) {
      await authRepository.revokeTokenFamily(session.familyId, "inactive-account", now);
      throw new AppError("This account is inactive", 403, "ACCOUNT_INACTIVE");
    }

    const tokens = await createSessionTokens(user, session.familyId, metadata);
    await authRepository.linkReplacement(session._id.toString(), tokens.sessionId);
    return { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, user: toPublicUser(user) };
  },

  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) return;
    await authRepository.revokeSessionByTokenHash(hashRefreshToken(refreshToken), "logout", new Date());
  },

  async getCurrentUser(userId: string): Promise<PublicUser> {
    const user = await authRepository.findUserById(userId);
    if (!user) throw new AppError("Authenticated user no longer exists", 401, "USER_NOT_FOUND");
    if (!user.isActive) throw new AppError("This account is inactive", 403, "ACCOUNT_INACTIVE");
    return toPublicUser(user);
  },

  async revokeSession(userId: string, sessionId: string): Promise<void> {
    const session = await authRepository.revokeOwnedSession(sessionId, userId, "user-revoked", new Date());
    if (!session) throw new AppError("Session was not found", 404, "SESSION_NOT_FOUND");
  },

  async revokeAllSessions(userId: string): Promise<void> {
    await authRepository.revokeAllUserSessions(userId, "user-revoked-all", new Date());
  },

  verifyAccessToken(token: string): AccessTokenClaims {
    const decoded = jsonwebtoken.verify(token, env.JWT_ACCESS_SECRET, {
      algorithms: ["HS256"],
      issuer: "alcovia-api",
      audience: "alcovia-client",
    });
    const result = accessTokenSchema.safeParse(decoded);
    if (!result.success) throw new AppError("Access token payload is invalid", 401, "INVALID_TOKEN");
    return result.data;
  },
};
