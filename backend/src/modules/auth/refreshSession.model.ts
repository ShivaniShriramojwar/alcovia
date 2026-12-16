import { model, Schema, type Types } from "mongoose";

export interface RefreshSessionRecord {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  revokeReason: string | null;
  replacedBySessionId: Types.ObjectId | null;
  reuseDetectedAt: Date | null;
  createdByIp: string | null;
  userAgent: string | null;
  lastUsedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const refreshSessionSchema = new Schema<RefreshSessionRecord>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    familyId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true, select: false },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    revokeReason: { type: String, default: null },
    replacedBySessionId: { type: Schema.Types.ObjectId, ref: "RefreshSession", default: null },
    reuseDetectedAt: { type: Date, default: null },
    createdByIp: { type: String, default: null },
    userAgent: { type: String, default: null },
    lastUsedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

refreshSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
refreshSessionSchema.index({ userId: 1, revokedAt: 1 });
refreshSessionSchema.index({ familyId: 1, revokedAt: 1 });

export const RefreshSessionModel = model<RefreshSessionRecord>("RefreshSession", refreshSessionSchema);
