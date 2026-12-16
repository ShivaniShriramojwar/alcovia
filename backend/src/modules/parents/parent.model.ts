import { model, Schema } from "mongoose";

import type { ParentRecord } from "./parent.types.js";

const parentSchema = new Schema<ParentRecord>({
  userId: { type: Schema.Types.ObjectId, ref: "User", default: undefined },
  firstName: { type: String, required: true, trim: true, maxlength: 80 },
  lastName: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, trim: true, lowercase: true, default: null },
  phone: { type: String, trim: true, default: null },
}, { timestamps: true });

parentSchema.index({ userId: 1 }, { unique: true, partialFilterExpression: { userId: { $type: "objectId" } } });
parentSchema.index({ email: 1 }, { sparse: true });

export const ParentProfileModel = model<ParentRecord>("ParentProfile", parentSchema);
