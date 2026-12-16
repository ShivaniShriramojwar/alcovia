import type { Types } from "mongoose";
export const QUESTION_TYPES = ["yes_no", "single_choice", "text"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];
export const QUESTION_STATUSES = ["DRAFT", "ACTIVE", "ARCHIVED"] as const;
export type QuestionStatus = (typeof QUESTION_STATUSES)[number];
export type Answer = string | boolean | number;
export interface QuestionRecord { _id: Types.ObjectId; text: string; type: QuestionType; options: string[]; category: string; status: QuestionStatus; required: boolean; skippable: boolean; validation: { minLength?: number; maxLength?: number; pattern?: string }; version: number; createdBy: Types.ObjectId; createdAt: Date; updatedAt: Date; }
export type BranchOperator = "EQUALS" | "NOT_EQUALS" | "CONTAINS" | "GREATER_THAN" | "GREATER_THAN_OR_EQUAL" | "LESS_THAN" | "LESS_THAN_OR_EQUAL";
export interface BranchCondition { questionId: string; operator: BranchOperator; value: Answer; }
export interface BranchRule { logic: "AND" | "OR"; conditions: BranchCondition[]; nextQuestionId: string | null; }
export interface FlowQuestion { questionId: Types.ObjectId; order: number; branches: BranchRule[]; defaultNextQuestionId: Types.ObjectId | null; }
export interface QuestionFlowRecord { _id: Types.ObjectId; flowKey: string; name: string; version: number; status: "DRAFT" | "PUBLISHED" | "ARCHIVED"; questions: FlowQuestion[]; completion: { minimumAnswered: number }; publishedAt: Date | null; createdBy: Types.ObjectId; createdAt: Date; updatedAt: Date; }
export interface QuestionSessionRecord { _id: Types.ObjectId; studentId: Types.ObjectId; flowId: Types.ObjectId; flowKey: string; flowVersion: number; currentQuestionId: Types.ObjectId | null; answers: Map<string, Answer>; skippedQuestionIds: Types.ObjectId[]; status: "IN_PROGRESS" | "COMPLETED"; startedAt: Date; completedAt: Date | null; createdAt: Date; updatedAt: Date; }
export interface QuestionResponseRecord { _id: Types.ObjectId; studentId: Types.ObjectId; sessionId: Types.ObjectId; questionId: Types.ObjectId; answer: Answer; submittedAt: Date; questionVersion: number; }
