import type { Pagination } from "@/features/students/types/student.types";
export const PAYMENT_STATUSES=["pending","success","failed","refunded"] as const;export type PaymentStatus=typeof PAYMENT_STATUSES[number];
export const PAYMENT_METHODS=["razorpay","upi","card","bank_transfer"] as const;export type PaymentMethod=typeof PAYMENT_METHODS[number];
export interface PaymentHistoryEntry{status:PaymentStatus;at:string;reason:string|null;source:"api"|"verification"|"webhook"|"refund"}
export interface PaymentRecord{_id:string;studentId:string;amount:number;currency:"INR";status:PaymentStatus;paymentMethod:PaymentMethod;provider:"razorpay";providerOrderId:string;providerPaymentId:string|null;idempotencyKey:string;failureReason:string|null;refundedAt:string|null;paidAt:string|null;history:PaymentHistoryEntry[];onboardingInitiatedAt:string|null;createdAt:string;updatedAt:string}
export interface PaymentListData{payments:PaymentRecord[];pagination:Pagination}
export interface PaymentCreateInput{studentId:string;amount:number;currency:"INR";paymentMethod:PaymentMethod;idempotencyKey:string}
export type TrialStatus="pending"|"active"|"expired"|"revoked";
export interface TrialHistoryEntry{status:TrialStatus;at:string;reason:string}
export interface TrialRecord{_id:string;studentId:string;parentName:string;parentEmail:string;parentPhone:string;assignedCroId:string;durationDays:number;startsAt:string|null;expiresAt:string|null;status:TrialStatus;grantedByUserId:string;history:TrialHistoryEntry[];onboardingInitiatedAt:string|null;createdAt:string;updatedAt:string}
export interface TrialCreateInput{studentId:string;parentName:string;parentEmail:string;parentPhone:string;assignedCroId:string;durationDays:number}
