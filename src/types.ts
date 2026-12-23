export type RoleId = 'aww' | 'ls' | 'cdpo' | 'dswo' | 'collector' | 'nodal' | 'officer' | 'auditor' | 'guardian' | 'admin';
export type DeptId = 'health' | 'food' | 'housing' | 'rural' | 'water' | 'social';
export type SectorName = 'Health' | 'Nutrition' | 'Food Security' | 'Housing' | 'Water & Sanitation' | 'Social Security' | 'Education & Development';
export type Priority = 'urgent' | 'high' | 'medium' | 'low';
export type Flag = 'returned' | 'clarification' | 'not_eligible' | 'on_hold' | 'escalated' | 'reopened' | 'unable_contact';
export type EligStatus =
  | 'potential' | 'unknown' | 'missing_info' | 'pending_verification' | 'verified_eligible' | 'verified_not_eligible'
  | 'applied' | 'approved' | 'received' | 'revalidation';
export type DocStatus = 'available' | 'missing' | 'review' | 'expired' | 'verified' | 'na';

export interface Persona {
  id: string; name: string; role: RoleId; title: string; scope: string;
  dept?: DeptId; centreId?: string; sectorId?: string; blockId?: string; householdId?: string; initials: string;
}
export interface Block { id: string; name: string }
export interface SectorG { id: string; name: string; blockId: string }
export interface Centre { id: string; name: string; sectorId: string; blockId: string; village: string; awwId: string }

export interface Measurement { date: string; heightCm: number; weightKg: number; muacCm?: number; source: 'poshan_mock' | 'local'; by?: string }
export interface Milestone { domain: string; label: string; level: 'independent' | 'assisted' | 'not_assessed' }
export interface Correction { id: string; childId: string; field: string; oldValue: string; newValue: string; reason: string; status: 'pending' | 'accepted' | 'rejected'; by: string; at: string }
export interface Child {
  id: string; name: string; dob: string; gender: 'Girl' | 'Boy'; centreId: string; householdId: string;
  enrolled: boolean; enrolDate: string; measurements: Measurement[];
  attendance: { month: string; pct: number }[]; thrDays: number; hcmDays: number;
  milestones: Milestone[]; flag?: { reason: string; since: string };
  immunisation: { vaccine: string; status: 'done' | 'due' | 'overdue'; date?: string }[];
  importBatch: string; importedOn: string; verified: boolean; lastUpdated: string;
}
export interface Member { name: string; relation: string; age: number; gender: string; tags: string[]; childId?: string }
export interface HHDoc { name: string; status: DocStatus; ref?: string; updated: string; by?: string }
export interface Answers {
  members?: string; income?: string; rationCard?: string; elderly?: string; widowDisabled?: string;
  houseType?: string; toilet?: string; water?: string; electricity?: string;
  immunisation?: string; lowWeight?: string; pregnant?: string;
  birthCert?: string; bank?: string; incomeCert?: string; notes?: string;
}
export interface Gap {
  key: string; sector: SectorName; dept: DeptId; title: string; schemeId: string; priority: Priority;
  reason: string; confidence: 'potential' | 'unknown'; missing: string[]; childId?: string; beneficiary: string; urgent?: boolean;
}
export interface ReviewNote { by: string; role: RoleId; at: string; action: string; text: string }
export interface Assessment {
  id: string; householdId: string; status: 'draft' | 'submitted' | 'returned' | 'forwarded' | 'approved';
  answers: Answers; step: number; gaps: Gap[]; submittedBy?: string; submittedAt?: string; notes: ReviewNote[]; ruleVersion: string;
}
export interface Household {
  id: string; centreId: string; headName: string; guardianName: string; guardianPhone: string; address: string; village: string;
  members: Member[]; income?: number; houseType?: string; toilet?: string; water?: string; rationCard?: string;
  docs: HHDoc[]; assessmentId?: string; hero?: boolean;
}
export interface TLEvent { at: string; actor: string; role: string; text: string; kind: 'system' | 'action' | 'verify' | 'issue' | 'done'; stage?: number; evidence?: string }
export interface IDoc { id: string; name: string; status: DocStatus; ref?: string; alt?: string; updated?: string; by?: string }
export interface Intervention {
  id: string; householdId: string; childId?: string; beneficiary: string; sector: SectorName; dept: DeptId; schemeId: string;
  title: string; reason: string; priority: Priority; urgent?: boolean; stage: number; flag?: Flag;
  assessmentId?: string; assignedOfficerId?: string; createdAt: string; dueAt: string;
  deadlines: { eligibility: string; documents: string; verification: string; delivery: string; receipt: string; revalidation?: string };
  eligibility: { status: EligStatus; ruleVersion: string; lastChecked: string; reasons: string[]; missing: string[]; note?: string };
  documents: IDoc[]; requiredActions: string[]; closureConditions: string[];
  delivery?: { by: string; at: string; detail: string; evidence: string };
  receipt?: { status: 'pending' | 'confirmed' | 'disputed'; by?: string; at?: string; note?: string };
  sampled?: boolean; auditDone?: boolean;
  internalNote?: string; clinicalNote?: string; timeline: TLEvent[]; decisionNote?: string;
}
export interface Task { id: string; title: string; toRole: RoleId; toUser?: string; householdId?: string; interventionId?: string; childId?: string; due: string; status: 'open' | 'done'; by: string; kind: 'measure' | 'visit' | 'docs' | 'assessment' | 'receipt' | 'follow' | 'review' }
export interface Visit {
  id: string; householdId: string; date: string; status: 'planned' | 'draft' | 'submitted' | 'reviewed'; by: string; byRole: RoleId;
  interventionIds: string[]; findings: Record<string, string>; observations: string; followUp: string; purpose: string;
}
export interface Notice { id: string; role: RoleId; userId?: string; dept?: DeptId; householdId?: string; title: string; body: string; at: string; type: string; link?: string; readBy: string[] }
export interface ImportBatch { id: string; file: string; source: string; at: string; by: string; rows: number; imported: number; duplicates: number; missingId: number; conflicts: number; status: 'completed' | 'review' | 'failed'; mock: boolean }
export interface ImportIssue { id: string; batch: string; type: 'duplicate' | 'missing_id' | 'conflict'; record: string; detail: string; status: 'open' | 'resolved'; resolution?: string }
export interface Inspection {
  id: string; interventionId: string; auditorId: string; status: 'assigned' | 'completed' | 'reinspect'; createdAt: string; dueAt: string;
  original: { delivered: string; date: string; by: string; evidence: string };
  observed?: { delivered: string; date: string; notes: string; matches: boolean };
  discrepancies: string[]; corrective: { id: string; text: string; status: 'open' | 'done'; assignedTo: string }[];
  history: { at: string; text: string; by: string }[]; recommendation?: string;
}
export interface Escalation { id: string; interventionId?: string; title: string; dept?: DeptId; raisedBy: string; raisedRole: RoleId; at: string; status: 'open' | 'resolved'; severity: 'high' | 'medium' | 'low'; note: string; responses: { by: string; at: string; text: string }[] }
export interface LogEntry { id: string; at: string; actor: string; role: string; action: string; target: string }
export interface Config { overallDays: number; sla: { eligibility: number; documents: number; verification: number; delivery: number; receipt: number }; urgentHours: number }
export interface AppState {
  v: number; children: Child[]; households: Household[]; assessments: Assessment[]; interventions: Intervention[];
  tasks: Task[]; visits: Visit[]; notices: Notice[]; imports: ImportBatch[]; issues: ImportIssue[]; inspections: Inspection[];
  escalations: Escalation[]; logs: LogEntry[]; corrections: Correction[]; config: Config; seq: number;
  accounts: { id: string; name: string; role: RoleId; active: boolean; jurisdiction: string }[];
  coordination: { id: string; by: string; text: string; at: string; status: 'open' | 'closed'; dept?: DeptId }[];
  reportRequests: { id: string; by: string; role: RoleId; name: string; at: string; status: 'queued' | 'ready' }[];
}
