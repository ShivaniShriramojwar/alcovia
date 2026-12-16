export const QUESTION_TYPES = ["yes_no", "single_choice", "text"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];
export type QuestionStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";
export type Answer = string | number | boolean;
export type BranchOperator = "EQUALS" | "NOT_EQUALS" | "CONTAINS" | "GREATER_THAN" | "GREATER_THAN_OR_EQUAL" | "LESS_THAN" | "LESS_THAN_OR_EQUAL";
export interface Question { _id: string; text: string; type: QuestionType; options: string[]; category: string; status: QuestionStatus; required: boolean; skippable: boolean; validation: { minLength?: number; maxLength?: number; pattern?: string }; version: number; createdAt: string; updatedAt: string; }
export interface BranchCondition { questionId: string; operator: BranchOperator; value: Answer; }
export interface BranchRule { logic: "AND" | "OR"; conditions: BranchCondition[]; nextQuestionId: string | null; }
export interface FlowQuestion { questionId: string; order: number; branches: BranchRule[]; defaultNextQuestionId: string | null; }
export interface QuestionFlow { _id: string; flowKey: string; name: string; version: number; status: "DRAFT" | "PUBLISHED" | "ARCHIVED"; questions: FlowQuestion[]; completion: { minimumAnswered: number }; publishedAt: string | null; createdAt: string; updatedAt: string; }
export interface QuestionSession { _id: string; studentId: string; flowId: string; flowKey: string; flowVersion: number; currentQuestionId: string | null; answers: Record<string, Answer>; skippedQuestionIds: string[]; status: "IN_PROGRESS" | "COMPLETED"; startedAt: string; completedAt: string | null; updatedAt: string; }
export interface CurrentQuestion { session: QuestionSession; question: Question | null; }
export interface QuestionResponse { _id: string; studentId: string; sessionId: string; questionId: string; answer: Answer; submittedAt: string; questionVersion: number; }
export interface QuestionInput { text: string; type: QuestionType; options: string[]; category: string; status?: QuestionStatus; required: boolean; skippable: boolean; validation: Question["validation"]; }
export interface FlowInput { flowKey: string; name: string; questions: FlowQuestion[]; completion: { minimumAnswered: number }; }
