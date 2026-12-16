import { model, Schema } from "mongoose";

import { ONBOARDING_STAGES, type StudentRecord } from "./student.types.js";

const studentProfileSchema = new Schema<StudentRecord>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", default: undefined },
    firstName: { type: String, required: true, trim: true, maxlength: 80 },
    lastName: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, trim: true, lowercase: true, default: null },
    phone: { type: String, trim: true, default: null },
    onboardingStage: { type: String, enum: ONBOARDING_STAGES, default: null },
    assignedCroId: { type: Schema.Types.ObjectId, ref: "CroProfile", default: null },
    assignmentHistory: [{
      croId: { type: Schema.Types.ObjectId, ref: "CroProfile", required: true },
      assignedAt: { type: Date, required: true },
      endedAt: { type: Date, default: null },
      assignedByUserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
      _id: false,
    }],
  },
  { timestamps: true },
);

studentProfileSchema.index({ userId: 1 }, { unique: true, partialFilterExpression: { userId: { $type: "objectId" } } });
studentProfileSchema.index({ assignedCroId: 1, createdAt: -1 });
studentProfileSchema.index({ onboardingStage: 1, createdAt: -1 });
studentProfileSchema.index({ firstName: "text", lastName: "text", email: "text" });

export const StudentProfileModel = model<StudentRecord>("StudentProfile", studentProfileSchema);
