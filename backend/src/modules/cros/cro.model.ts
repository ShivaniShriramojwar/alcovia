import { model, Schema } from "mongoose";

import type { CroRecord } from "./cro.types.js";

const croSchema = new Schema<CroRecord>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  employeeCode: { type: String, required: true, trim: true, uppercase: true, unique: true },
  isActive: { type: Boolean, default: true, required: true },
}, { timestamps: true });

croSchema.index({ isActive: 1, createdAt: -1 });

export const CroProfileModel = model<CroRecord>("CroProfile", croSchema);
