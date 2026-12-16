import type{OnboardingStage,Pagination}from"@/features/students/types/student.types";
export interface StageHistoryEntry{from:OnboardingStage|null;to:OnboardingStage;changedAt:string;changedByUserId:string|null;reason:string}
export interface OnboardingRecord{_id:string;studentId:string;sourceType:"payment"|"trial";sourceId:string;stage:OnboardingStage;stageHistory:StageHistoryEntry[];startedAt:string;completedAt:string|null;createdAt:string;updatedAt:string}
export interface OnboardingListData{onboarding:OnboardingRecord[];pagination:Pagination;summary:Record<OnboardingStage,number>}
export interface ParentLinkInfo{studentId:string;expiresAt:string}
export interface ParentLinkCreated{token:string;expiresAt:string}
export interface ParentFormInput{firstName:string;lastName:string;email:string;phone:string;relationship:string}
export const STAGE_LABELS:Record<OnboardingStage,string>={payment_completed:"Payment completed",parent_form_pending:"Parent form pending",app_activation_pending:"App activation pending",student_onboarding:"Student onboarding",active:"Active"};
export const NEXT_STAGE:Partial<Record<OnboardingStage,OnboardingStage>>={payment_completed:"parent_form_pending",parent_form_pending:"app_activation_pending",app_activation_pending:"student_onboarding",student_onboarding:"active"};
