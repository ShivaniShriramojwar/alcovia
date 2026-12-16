import { model, Schema, type Types } from "mongoose";

export interface StudentGuardianRecord {
  _id: Types.ObjectId;
  studentId: Types.ObjectId;
  parentId: Types.ObjectId;
  relationship: string;
  isPrimary: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const studentGuardianSchema = new Schema<StudentGuardianRecord>({
  studentId: { type: Schema.Types.ObjectId, ref: "StudentProfile", required: true },
  parentId: { type: Schema.Types.ObjectId, ref: "ParentProfile", required: true },
  relationship: { type: String, required: true, trim: true, maxlength: 40 },
  isPrimary: { type: Boolean, default: false },
}, { timestamps: true });

studentGuardianSchema.index({ studentId: 1, parentId: 1 }, { unique: true });
studentGuardianSchema.index({ parentId: 1, createdAt: -1 });

export const StudentGuardianModel = model<StudentGuardianRecord>("StudentGuardian", studentGuardianSchema);
