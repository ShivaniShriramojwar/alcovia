import type { Types } from "mongoose";

export interface CroRecord {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  employeeCode: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
