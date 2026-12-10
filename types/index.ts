/* File: types/index.ts | Defines shared data types for reports, cases and workspaces. */
export type Role = 'student' | 'src' | 'management' | 'sasria' | 'stakeholder' | 'admin';
export type Provenance = 'Sample data' | 'Verified historical evidence' | 'Unverified/incomplete research record' | 'Planned functionality';
export type Status = 'Submitted' | 'Acknowledged' | 'Under Review' | 'Assigned' | 'Awaiting Stakeholder Response' | 'Intervention Proposed' | 'Action in Progress' | 'Resolution Proposed' | 'Resolved' | 'Escalated' | 'Reopened';
export type Priority = 'Routine' | 'Priority review' | 'Urgent support';
export interface User { id: string; name: string; role: Role; organisation?: string }
export interface University { id: string; name: string; province: string; campus: string; campuses: readonly string[]; campusSource: string; campusNote?: string }
export interface CaseAssignment { owner: string; department: string; due: string }
export interface Commitment { id: string; description: string; owner: string; due: string; state: 'Promised' | 'Implemented' | 'Verified'; evidence?: string }
export interface Intervention { id: string; text: string; rationale: string; verdict: 'Accepted' | 'Modified' | 'Rejected' }
export interface CaseTimeline { id: string; at: string; author: string; text: string; public: boolean; status: Status }
export interface Stakeholder { organisation: string; responsibility: string; acknowledged: boolean }
export interface Grievance {
  id: string; title: string; description: string; reporter: string; university: string; campus: string;
  categories: string[]; created: string; status: Status; confidential: boolean; collective: boolean;
  participants: string[]; privateNotes: Record<string,string>; assignment?: CaseAssignment; commitments: Commitment[];
  updates: CaseTimeline[]; referrals: Stakeholder[]; interventions: Intervention[]; priorityOverride?: { value: Priority; reason: string };
  attachment?: string; consent: boolean; channel: string; confirmedAt?: string; acknowledgementAt?: string;
}
export interface CollectiveGrievance extends Grievance { collective: true }
export interface Notification { id: string; caseId?: string; title: string; text: string; at: string; to: Role; organisation?: string; readBy: string[] }
export interface SourceEvidence { title: string; url: string; provenance: Provenance; limitations: string }
export interface HistoricalCase { id: string; university: string; year: number; categories: string[]; summary: string; response: string; outcome: string; source: SourceEvidence }
export interface FinancialLoss { university: string; province: string; year: number; amount: number | null; type: string; category: string; source: SourceEvidence }
export interface Meeting { id: string; title: string; date: string; agenda: string; notes: string; role: Role; organisation?: string }
export interface Preferences { sla: number; notifications: boolean; largeText: boolean }
export interface DemoState { cases: Grievance[]; notifications: Notification[]; meetings: Meeting[]; nudges: string[]; preferences: Preferences }
export interface ReportInput { title: string; description: string; university: string; campus: string; categories: string[]; confidential: boolean; collective: boolean; consent: boolean; channel: string; attachment?: string }
export interface Classification {
  categories: string[];
  stakeholders: string[];
  pathway: string;
  question: string;
  suggested_categories?: string[];
  review_required?: boolean;
  confidential_support?: boolean;
  method?: string;
  model_note?: string;
}
export interface ModelScores { accuracy: number; macro_precision: number; macro_recall: number; macro_f1: number; training_f1: number; f1_gap: number }
export interface ModelEvaluationReport { selected_model: string; encoder: string; method: string; comparison: Array<ModelScores & { model: string }>; folds: Array<ModelScores & { fold: number }>; limitations: string }
export interface AssistantTurn { speaker: 'user' | 'assistant'; text: string }
export interface AssistantReply { reply: string; links: Array<{ path: string; title: string }>; safety_support: boolean }
export interface ResponseHistory { observations: number; median_reported_response_days: number | null; by_year: Array<{ year: number; observations: number; median_reported_response_days: number }>; limitations?: string }
