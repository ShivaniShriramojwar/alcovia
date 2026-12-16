import type { Types } from "mongoose";

export interface ParentRecord {
  _id: Types.ObjectId;
  userId: Types.ObjectId | null;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  createdAt: Date;
  updatedAt: Date;
}
