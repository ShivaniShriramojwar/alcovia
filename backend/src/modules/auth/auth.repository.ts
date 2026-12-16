import { Types } from "mongoose";

import { RefreshSessionModel } from "./refreshSession.model.js";
import { UserModel } from "../users/user.model.js";

export const authRepository = {
  findUserByEmailWithPassword: (email: string) =>
    UserModel.findOne({ email }).select("+passwordHash").exec(),

  findUserById: (userId: string) => UserModel.findById(userId).exec(),

  updateLastLogin: (userId: string, lastLoginAt: Date) =>
    UserModel.findByIdAndUpdate(userId, { $set: { lastLoginAt } }).exec(),

  createSession: (input: {
    userId: string;
    familyId: string;
    tokenHash: string;
    expiresAt: Date;
    createdByIp?: string;
    userAgent?: string;
  }) => RefreshSessionModel.create({
    userId: new Types.ObjectId(input.userId),
    familyId: input.familyId,
    tokenHash: input.tokenHash,
    expiresAt: input.expiresAt,
    createdByIp: input.createdByIp ?? null,
    userAgent: input.userAgent ?? null,
  }),

  findSessionByTokenHash: (tokenHash: string) =>
    RefreshSessionModel.findOne({ tokenHash }).select("+tokenHash").exec(),

  claimSessionForRotation: (sessionId: string, now: Date) =>
    RefreshSessionModel.findOneAndUpdate(
      { _id: sessionId, revokedAt: null, expiresAt: { $gt: now } },
      { $set: { revokedAt: now, revokeReason: "rotated", lastUsedAt: now } },
      { returnDocument: "after" },
    ).exec(),

  linkReplacement: (sessionId: string, replacementId: string) =>
    RefreshSessionModel.findByIdAndUpdate(sessionId, {
      $set: { replacedBySessionId: new Types.ObjectId(replacementId) },
    }).exec(),

  revokeSessionByTokenHash: (tokenHash: string, reason: string, now: Date) =>
    RefreshSessionModel.findOneAndUpdate(
      { tokenHash, revokedAt: null },
      { $set: { revokedAt: now, revokeReason: reason, lastUsedAt: now } },
      { returnDocument: "after" },
    ).exec(),

  revokeOwnedSession: (sessionId: string, userId: string, reason: string, now: Date) =>
    RefreshSessionModel.findOneAndUpdate(
      { _id: sessionId, userId: new Types.ObjectId(userId), revokedAt: null },
      { $set: { revokedAt: now, revokeReason: reason } },
      { returnDocument: "after" },
    ).exec(),

  revokeAllUserSessions: (userId: string, reason: string, now: Date) =>
    RefreshSessionModel.updateMany(
      { userId: new Types.ObjectId(userId), revokedAt: null },
      { $set: { revokedAt: now, revokeReason: reason } },
    ).exec(),

  revokeTokenFamily: (familyId: string, reason: string, now: Date) =>
    RefreshSessionModel.updateMany(
      { familyId, revokedAt: null },
      { $set: { revokedAt: now, revokeReason: reason, reuseDetectedAt: now } },
    ).exec(),
};
