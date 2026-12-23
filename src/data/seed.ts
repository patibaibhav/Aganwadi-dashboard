import type {
  Answers, Assessment, AppState, Child, Config, DeptId, EligStatus, Flag, Gap, Household, IDoc, ImportBatch, ImportIssue, Inspection, Intervention,
  Member, Milestone, Notice, Priority, SectorName, Task, TLEvent, Visit,
} from '../types';
import { DEMO_TODAY, RULE_VERSION, centres, docsFor, officersOf, personas, screen, sectorDept, schemeById, blocks, sectors } from './ref';
import { addDays, ageMonths, daysBetween, expectedHeight, expectedWeight } from '../util';

export const STATE_VERSION = 4;
export const defaultConfig: Config = { overallDays: 26, sla: { eligibility: 7, documents: 10, verification: 14, delivery: 21, receipt: 26 }, urgentHours: 24 };

function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = rng(20261222);
const pick = <T,>(a: T[]) => a[Math.floor(R() * a.length)];
const between = (a: number, b: number) => Math.floor(a + R() * (b - a + 1));

const girls = ['Anjali', 'Diya', 'Pooja', 'Sneha', 'Lipsa', 'Rani', 'Sunita', 'Mamata', 'Puja', 'Kabita', 'Smruti', 'Itishree', 'Sanjana', 'Reena', 'Asha', 'Tulasi'];
const boys = ['Aarav', 'Bablu', 'Rohan', 'Sagar', 'Deepak', 'Manas', 'Sourav', 'Ankit', 'Biswa', 'Raju', 'Chinmay', 'Tapan', 'Akash', 'Santosh', 'Pintu', 'Laxman'];
const surnames = ['Naik', 'Behera', 'Mohanty', 'Sahoo', 'Minz', 'Kisan', 'Toppo', 'Lakra', 'Dehury', 'Pradhan', 'Majhi', 'Munda', 'Xess', 'Barla', 'Tirkey', 'Patra', 'Bag', 'Oram'];
const moms = ['Sabita', 'Gita', 'Rina', 'Kumari', 'Basanti', 'Parbati', 'Sulochana', 'Mina', 'Jharana', 'Sarojini', 'Padma', 'Rekha', 'Nandini', 'Laxmipriya'];
const dads = ['Rajesh', 'Suresh', 'Ramesh', 'Prakash', 'Mahesh', 'Dinesh', 'Kishore', 'Bijay', 'Naresh', 'Sanjay', 'Hari', 'Gobinda'];

const aD = (n: number) => addDays(DEMO_TODAY, n);
const mask = () => `REF-••••${String(between(1000, 9999))}`;

function buildChild(id: string, name: string, gender: 'Girl' | 'Boy', dob: string, centreId: string, hh: string, o: { lastGap?: number; weightFactor?: number; low?: boolean; imm?: 'ok' | 'due'; batch?: string; verified?: boolean; attLow?: boolean } = {}): Child {
  const last = o.lastGap ?? between(5, 40);
  const dates = [last + 270, last + 180, last + 90, last].map(n => aD(-n)).filter(d => d > dob);
  const wf = o.weightFactor ?? 1;
  const measurements = dates.map((d, i) => {
    const m = Math.max(1, Math.floor(daysBetween(dob, d) / 30.4));
    const f = i === dates.length - 1 ? wf : 1 - (1 - wf) * 0.3;
    return { date: d, heightCm: +(expectedHeight(m) * (0.985 + R() * 0.03)).toFixed(1), weightKg: +(expectedWeight(m) * f * (0.97 + R() * 0.06)).toFixed(1), muacCm: m > 6 ? +(13.2 + R() * 1.2 - (f < 0.88 ? 1.3 : 0)).toFixed(1) : undefined, source: (i < dates.length - 1 ? 'poshan_mock' : (R() > 0.4 ? 'local' : 'poshan_mock')) as 'poshan_mock' | 'local', by: 'AWW' };
  });
  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const attendance = months.map(m => ({ month: m, pct: Math.max(30, Math.min(98, Math.round((o.attLow ? 52 : 78) + (R() - 0.5) * 22))) }));
  const age = ageMonths(dob);
  const lvl = (th: number): Milestone['level'] => (age < th - 6 ? 'not_assessed' : age >= th + 6 ? (R() > 0.15 ? 'independent' : 'assisted') : R() > 0.5 ? 'assisted' : 'not_assessed');
  const milestones: Milestone[] = [
    { domain: 'Gross motor', label: 'Walks and runs steadily', level: lvl(18) }, { domain: 'Fine motor', label: 'Holds crayon and scribbles', level: lvl(24) },
    { domain: 'Language', label: 'Speaks short sentences', level: lvl(30) }, { domain: 'Social-emotional', label: 'Plays with other children', level: lvl(30) },
    { domain: 'Cognitive', label: 'Sorts objects by colour', level: lvl(40) }, { domain: 'Self-care', label: 'Feeds self with a spoon', level: lvl(24) },
  ];
  const overdue = o.imm === 'due';
  const immunisation: Child['immunisation'] = [
    { vaccine: 'BCG', status: 'done', date: addDays(dob, 3) },
    { vaccine: 'Pentavalent (3 doses)', status: age >= 4 ? 'done' : 'due', date: age >= 4 ? addDays(dob, 120) : undefined },
    { vaccine: 'Measles–Rubella 1', status: age < 9 ? 'due' : overdue ? 'overdue' : 'done', date: age >= 9 && !overdue ? addDays(dob, 280) : undefined },
    { vaccine: 'Measles–Rubella 2 / booster', status: age < 16 ? 'due' : overdue ? 'overdue' : 'done', date: age >= 16 && !overdue ? addDays(dob, 500) : undefined },
  ];
  const lm = measurements[measurements.length - 1]; const ratio = lm ? lm.weightKg / expectedWeight(Math.max(1, Math.floor(daysBetween(dob, lm.date) / 30.4))) : 1;
  const sinceLast = measurements.length ? daysBetween(measurements[measurements.length - 1].date, DEMO_TODAY) : 999;
  let flag: Child['flag'];
  if (o.low || ratio < 0.84) flag = { reason: 'Latest weight is lower than expected for age (screening only — not a diagnosis)', since: aD(-Math.min(last, 12)) };
  else if (sinceLast > 75) flag = { reason: `No measurement for ${sinceLast} days — remeasurement due`, since: aD(-5) };
  else if (o.attLow) flag = { reason: 'Attendance below 60% for 2 months', since: aD(-9) };
  return {
    id, name, dob, gender, centreId, householdId: hh, enrolled: true, enrolDate: addDays(dob, between(200, 900)) > DEMO_TODAY ? aD(-300) : addDays(dob, between(200, 900)),
    measurements, attendance, thrDays: between(18, 30), hcmDays: between(14, 24), milestones, flag, immunisation,
    importBatch: o.batch ?? 'IMP-2026-11', importedOn: '2026-11-28', verified: o.verified ?? R() > 0.35, lastUpdated: measurements.length ? measurements[measurements.length - 1].date : '2026-11-28',
  };
}

const awwNameFor = (cid: string) => (cid === 'C1' ? 'Lakshmi Naik' : `AWW, ${centres.find(c => c.id === cid)?.name}`);
const lsNameFor = (cid: string) => { const s = centres.find(c => c.id === cid)!.sectorId; return s === 'S1' ? 'Rashmi Panda' : `Lady Supervisor, ${sectors.find(x => x.id === s)?.name}`; };
const cdpoNameFor = (cid: string) => { const b = centres.find(c => c.id === cid)!.blockId; return b === 'B1' ? 'Sunita Mohanty' : `CDPO, ${blocks.find(x => x.id === b)?.name}`; };
const nodalOf = (d: DeptId) => personas.find(p => p.role === 'nodal' && p.dept === d)!;
const offName = (id?: string) => personas.find(p => p.id === id)?.name ?? 'Officer';

const OFFSET: Record<number, number> = { 1: 0, 2: 0, 3: 1, 4: 3, 5: 4, 6: 7, 7: 9, 8: 12, 9: 13, 10: 17, 11: 19, 12: 21, 13: 22 };
const reqActions: Record<SectorName, string[]> = {
  Health: ['Contact family and schedule visit', 'Provide service and record in health card', 'Confirm with guardian'],
  Nutrition: ['Examine child at health centre', 'Share plan with family', 'Schedule re-measurement in 30 days'],
  'Food Security': ['Verify documents of added member', 'Update card at supply office', 'Hand over updated entitlement'],
  Housing: ['Verify site and land record', 'Obtain sanction order', 'Release first instalment', 'Stage-wise inspection'],
  'Water & Sanitation': ['Survey site', 'Issue work order', 'Confirm working facility with family'],
  'Social Security': ['Verify age/status proof', 'Issue sanction order', 'Start monthly credit and confirm receipt'],
  'Education & Development': ['Specialist observation', 'Agree support plan with family'],
};

export interface IntOpts {
  id: string; hh: string; centreId: string; childId?: string; beneficiary: string; schemeId: string; title: string; reason: string; priority?: Priority; urgent?: boolean;
  stage: number; flag?: Flag; created: string; officerId?: string; assessmentId?: string; elig?: EligStatus; missing?: string[]; docMissing?: number; sampled?: boolean;
}
export function buildIntervention(o: IntOpts): Intervention {
  const s = schemeById(o.schemeId)!;
  const dept = s.dept;
  const sla = defaultConfig.sla;
  const officer = o.officerId ?? (o.stage >= 6 ? pick(officersOf(dept)).id : undefined);
  const stage = o.stage;
  const elig: EligStatus = o.elig ?? (stage >= 13 ? 'received' : stage >= 11 ? 'approved' : stage >= 8 ? 'verified_eligible' : stage >= 6 ? 'pending_verification' : 'potential');
  const docs: IDoc[] = docsFor(o.schemeId).map((d, i) => {
    let status: IDoc['status'] = 'available';
    if (stage >= 8) status = 'verified';
    else if (stage === 7) status = i === (o.docMissing ?? 0) ? 'missing' : i === 1 ? 'review' : 'verified';
    else if (stage === 6) status = i === 0 ? 'review' : 'available';
    else status = i === 0 && R() > 0.5 ? 'missing' : 'available';
    return { id: `D${i + 1}`, name: d.name, alt: d.alt, status, ref: status === 'missing' ? undefined : mask(), updated: (d => d > DEMO_TODAY ? DEMO_TODAY : d)(addDays(o.created, i === 0 ? 0 : Math.min(i, 2))), by: status === 'verified' ? offName(officer) : 'AWW' };
  });
  const sampled = o.sampled ?? (!!o.urgent || parseInt(o.id.slice(-2), 10) % 3 === 0);
  const tl: TLEvent[] = [];
  const at = (n: number, t = '10:30') => addDays(o.created, OFFSET[n] ?? 0) + 'T' + t;
  const aww = awwNameFor(o.centreId), ls = lsNameFor(o.centreId), cdpo = cdpoNameFor(o.centreId), nodal = nodalOf(dept);
  tl.push({ at: o.created + 'T09:00', actor: 'Screening rules', role: 'System', kind: 'system', stage: 1, text: `Potential gap identified (${RULE_VERSION}). ${o.reason}` });
  tl.push({ at: o.created + 'T11:15', actor: aww, role: 'AWW', kind: 'action', stage: 2, text: 'Household assessment completed and submitted for review.' });
  if (stage > 3) tl.push({ at: at(3), actor: ls, role: 'Lady Supervisor', kind: 'verify', stage: 3, text: 'Assessment reviewed, confirmed and forwarded to CDPO.' });
  if (stage > 4) tl.push({ at: at(4), actor: cdpo, role: 'CDPO', kind: 'verify', stage: 4, text: `Referral approved and routed to ${dept === 'health' ? 'Health' : s.name.split('(')[0].trim()} department.` });
  if (stage > 5) tl.push({ at: at(5), actor: nodal.name, role: 'Nodal Officer', kind: 'action', stage: 5, text: `Case allocated to ${offName(officer)}.` });
  if (stage > 6) tl.push({ at: at(6), actor: offName(officer), role: 'Department Officer', kind: 'verify', stage: 6, text: stage === 7 ? 'Eligibility checked — documents required before decision.' : 'Eligibility checked against scheme rules.' });
  if (stage > 7) tl.push({ at: at(7), actor: offName(officer), role: 'Department Officer', kind: 'verify', stage: 7, text: 'Documents received and verified.' });
  if (stage > 8) tl.push({ at: at(8), actor: offName(officer), role: 'Department Officer', kind: 'verify', stage: 8, text: 'Official decision recorded: eligible.' });
  if (stage > 9) tl.push({ at: at(9), actor: offName(officer), role: 'Department Officer', kind: 'done', stage: 9, text: 'Approved / sanctioned.' });
  if (stage > 10) tl.push({ at: at(10), actor: offName(officer), role: 'Department Officer', kind: 'done', stage: 10, text: 'Benefit / service delivery reported by the department.', evidence: 'EVD-' + o.id.slice(-4) });
  if (stage > 11) tl.push({ at: at(11), actor: 'Guardian', role: 'Guardian', kind: 'verify', stage: 11, text: 'Guardian confirmed receipt.' });
  if (stage > 12) tl.push({ at: at(12), actor: 'Independent check', role: 'Auditor', kind: 'done', stage: 12, text: 'Verified closure — all closure conditions met.' });
  const delivered = stage > 10;
  return {
    id: o.id, householdId: o.hh, childId: o.childId, beneficiary: o.beneficiary, sector: s.sector, dept, schemeId: o.schemeId, title: o.title, reason: o.reason,
    priority: o.priority ?? 'medium', urgent: o.urgent, stage, flag: o.flag, assessmentId: o.assessmentId, assignedOfficerId: officer && stage >= 6 ? officer : undefined, createdAt: o.created,
    dueAt: o.urgent ? addDays(o.created, 1) : addDays(o.created, 26),
    deadlines: { eligibility: addDays(o.created, sla.eligibility), documents: addDays(o.created, sla.documents), verification: addDays(o.created, sla.verification), delivery: addDays(o.created, sla.delivery), receipt: addDays(o.created, sla.receipt), revalidation: schemeById(o.schemeId)!.revalidation.startsWith('Not') ? undefined : addDays(o.created, 365) },
    eligibility: { status: elig, ruleVersion: RULE_VERSION, lastChecked: stage >= 6 ? at(6).slice(0, 10) : o.created, reasons: [o.reason], missing: o.missing ?? [] },
    documents: docs, requiredActions: reqActions[s.sector], sampled,
    closureConditions: ['Official decision recorded with reason', 'Delivery recorded by the department', 'Receipt confirmed by guardian or authorised checker', ...(sampled ? ['Independent audit inspection completed'] : [])],
    delivery: delivered ? { by: offName(officer), at: at(10).slice(0, 10), detail: `${o.title} — delivered as per sanction`, evidence: 'EVD-' + o.id.slice(-4) } : undefined,
    receipt: delivered ? { status: stage > 11 ? 'confirmed' : 'pending', by: stage > 11 ? 'Guardian' : undefined, at: stage > 11 ? at(11).slice(0, 10) : undefined } : undefined,
    auditDone: stage >= 13 ? true : undefined,
    timeline: tl,
    internalNote: stage >= 6 ? 'Officer working note: documents cross-checked with local records.' : undefined,
    clinicalNote: dept === 'health' && stage >= 6 ? 'Clinical note (restricted): examination findings recorded by medical staff; shared only with Health department.' : undefined,
  };
}

export function buildSeed(): AppState {
  const children: Child[] = [];
  const households: Household[] = [];
  const assessments: Assessment[] = [];
  const interventions: Intervention[] = [];
  const tasks: Task[] = [];
  const visits: Visit[] = [];
  const inspections: Inspection[] = [];
  let tid = 1, intSeq = 200;

  // ---------- Hero 1: HH-0142 (Naik) ----------
  const hh1: Household = {
    id: 'HH-0142', centreId: 'C1', headName: 'Rajesh Naik', guardianName: 'Sabita Naik', guardianPhone: '98••••••21', address: 'Ward 4, Near Community Hall, Kansbahal', village: 'Kansbahal', income: 78000, houseType: 'semi', toilet: 'yes', water: 'handpump', rationCard: 'member_missing', hero: true, assessmentId: 'AS-0142',
    members: [
      { name: 'Sabita Naik', relation: 'Mother / guardian', age: 29, gender: 'F', tags: ['Guardian'] }, { name: 'Rajesh Naik', relation: 'Father (head of household)', age: 33, gender: 'M', tags: ['Daily wage worker'] },
      { name: 'Kamala Naik', relation: 'Grandmother', age: 64, gender: 'F', tags: ['Widow', 'Elderly'] },
      { name: 'Aarav Naik', relation: 'Son', age: 3, gender: 'M', tags: ['Enrolled'], childId: 'CH-0142-A' }, { name: 'Anjali Naik', relation: 'Daughter', age: 1, gender: 'F', tags: ['Enrolled'], childId: 'CH-0142-B' },
      { name: 'Bablu Naik', relation: 'Son', age: 5, gender: 'M', tags: ['Enrolled'], childId: 'CH-0142-C' },
    ],
    docs: [{ name: 'Ration card', status: 'review', ref: 'REF-••••5521', updated: '2026-10-12' }, { name: 'Bank passbook (masked)', status: 'verified', ref: 'REF-••••3347', updated: '2026-10-20' }, { name: 'Birth certificate — Anjali', status: 'missing', updated: '2026-11-30' }, { name: 'Income certificate', status: 'expired', ref: 'REF-••••9012', updated: '2025-09-01' }],
  };
  households.push(hh1);
  children.push(buildChild('CH-0142-A', 'Aarav Naik', 'Boy', '2023-10-14', 'C1', 'HH-0142', { lastGap: 11, weightFactor: 0.8, low: true, imm: 'ok', batch: 'IMP-2026-11', verified: true }));
  children.push(buildChild('CH-0142-B', 'Anjali Naik', 'Girl', '2025-04-09', 'C1', 'HH-0142', { lastGap: 18, imm: 'ok', verified: true }));
  children.push(buildChild('CH-0142-C', 'Bablu Naik', 'Boy', '2021-08-21', 'C1', 'HH-0142', { lastGap: 25, imm: 'ok', verified: false }));
  const gaps1: Gap[] = [];
  assessments.push({
    id: 'AS-0142', householdId: 'HH-0142', status: 'approved', step: 3, ruleVersion: RULE_VERSION, gaps: gaps1,
    answers: { members: '6', income: '78000', rationCard: 'member_missing', elderly: '1', widowDisabled: 'yes', houseType: 'semi', toilet: 'yes', water: 'handpump', electricity: 'yes', immunisation: 'no', lowWeight: 'yes', birthCert: 'no', bank: 'yes', incomeCert: 'no' },
    submittedBy: 'Lakshmi Naik', submittedAt: '2026-10-13',
    notes: [
      { by: 'Rashmi Panda', role: 'ls', at: '2026-10-14T15:00', action: 'Returned for correction', text: 'Annual income and the elderly member’s details are missing. Please complete and resubmit.' },
      { by: 'Lakshmi Naik', role: 'aww', at: '2026-10-15T10:10', action: 'Resubmitted', text: 'Added income (₹78,000) and widow status for Kamala Naik after home visit.' },
      { by: 'Rashmi Panda', role: 'ls', at: '2026-10-16T12:00', action: 'Confirmed & forwarded', text: 'Details verified against visit notes.' },
      { by: 'Sunita Mohanty', role: 'cdpo', at: '2026-10-17T11:30', action: 'Approved & routed', text: 'Routed to Health, Food, Housing and Social Security.' },
    ],
  });
  const mkH = (o: IntOpts) => { const i = buildIntervention(o); interventions.push(i); return i; };
  const medical = mkH({ id: 'INT-26-0101', hh: 'HH-0142', centreId: 'C1', childId: 'CH-0142-A', beneficiary: 'Aarav Naik (3 yr 2 mo)', schemeId: 'SCH-MED', title: 'Medical check & nutrition referral', reason: 'Weight at last measurement is lower than expected for age. Screening flag only — not a diagnosis.', priority: 'urgent', urgent: true, stage: 6, created: '2026-12-14', officerId: 'p-off-health', assessmentId: 'AS-0142' });
  medical.dueAt = '2026-12-22';
  medical.eligibility.status = 'pending_verification';
  const imm = mkH({ id: 'INT-26-0102', hh: 'HH-0142', centreId: 'C1', childId: 'CH-0142-B', beneficiary: 'Anjali Naik (1 yr 8 mo)', schemeId: 'SCH-IMM', title: 'Immunisation follow-up', reason: 'Booster dose recorded as overdue.', priority: 'high', stage: 13, created: '2026-10-15', officerId: 'p-off-health2', assessmentId: 'AS-0142', sampled: true });
  imm.timeline.find(t => t.stage === 11)!.actor = 'Sabita Naik'; imm.receipt!.by = 'Sabita Naik (guardian)';
  imm.timeline.push({ at: '2026-11-06T12:00', actor: 'Ranjan Mahapatra', role: 'Auditor', kind: 'done', stage: 12, text: 'Independent inspection: vaccination entry matched health card. No discrepancy.' });
  const ration = mkH({ id: 'INT-26-0103', hh: 'HH-0142', centreId: 'C1', childId: 'CH-0142-B', beneficiary: 'Anjali Naik (not listed on ration card)', schemeId: 'SCH-RC', title: 'Ration card member inclusion', reason: 'Daughter Anjali is not listed on the household ration card.', priority: 'high', stage: 7, flag: 'escalated', created: '2026-11-16', officerId: 'p-off-food', assessmentId: 'AS-0142', elig: 'missing_info', missing: ['Birth certificate of Anjali Naik'], docMissing: 1 });
  ration.dueAt = '2026-12-12';
  ration.timeline.push({ at: '2026-12-13T09:00', actor: 'System', role: 'System', kind: 'issue', text: 'Deadline passed — case is overdue.' }, { at: '2026-12-15T16:20', actor: 'Bimal Dash', role: 'Nodal Officer', kind: 'issue', text: 'Escalated: birth certificate still pending from family; AWW to assist with registration.' });
  const housing = mkH({ id: 'INT-26-0104', hh: 'HH-0142', centreId: 'C1', beneficiary: 'Naik household', schemeId: 'SCH-HOUSE', title: 'Rural housing assistance', reason: 'Lives in a semi-pucca house and reported income ₹78,000 is below the pilot limit.', priority: 'medium', stage: 6, created: '2026-12-02', officerId: 'p-off-housing', assessmentId: 'AS-0142', elig: 'potential' });
  const pension = mkH({ id: 'INT-26-0105', hh: 'HH-0142', centreId: 'C1', beneficiary: 'Kamala Naik (64, widow)', schemeId: 'SCH-PENS', title: 'Widow / elderly pension application', reason: 'Widowed elderly member; income within pilot limit.', priority: 'medium', stage: 10, flag: 'reopened', created: '2026-10-18', officerId: 'p-off-social', assessmentId: 'AS-0142', sampled: true, elig: 'verified_eligible' });
  pension.receipt = { status: 'disputed', by: 'Sabita Naik (guardian)', at: '2026-12-14', note: 'Pension credit not seen in the bank account.' };
  pension.delivery = { by: 'Pramila Xess', at: '2026-12-05', detail: 'First pension instalment ₹700 credited (department record)', evidence: 'EVD-0105' };
  pension.timeline = pension.timeline.filter(t => (t.stage ?? 0) < 10).concat([
    { at: '2026-12-05T14:00', actor: 'Pramila Xess', role: 'Department Officer', kind: 'done', stage: 10, text: 'Delivery reported: first instalment ₹700 credited (department record).', evidence: 'EVD-0105' },
    { at: '2026-12-14T17:40', actor: 'Sabita Naik', role: 'Guardian', kind: 'issue', text: 'Guardian reported NOT receiving the pension. Receipt disputed.' },
    { at: '2026-12-14T17:41', actor: 'System', role: 'System', kind: 'issue', text: 'Case reopened. Original delivery record preserved. Independent re-inspection requested.' },
  ]);
  inspections.push({
    id: 'INS-0105', interventionId: 'INT-26-0105', auditorId: 'p-auditor', status: 'reinspect', createdAt: '2026-12-15', dueAt: '2026-12-28',
    original: { delivered: 'First pension instalment ₹700 credited', date: '2026-12-05', by: 'Pramila Xess', evidence: 'EVD-0105' }, discrepancies: [], corrective: [],
    history: [{ at: '2026-12-15T09:00', text: 'Re-inspection requested after receipt dispute.', by: 'System' }],
  });
  inspections.push({
    id: 'INS-0102', interventionId: 'INT-26-0102', auditorId: 'p-auditor', status: 'completed', createdAt: '2026-10-30', dueAt: '2026-11-10',
    original: { delivered: 'Booster dose given at village session', date: '2026-10-28', by: 'Sarita Kisan', evidence: 'EVD-0102' },
    observed: { delivered: 'Booster dose entry found on health card', date: '2026-11-06', notes: 'Card seen at home; entry matches.', matches: true }, discrepancies: [], corrective: [],
    history: [{ at: '2026-11-06T12:00', text: 'Inspection completed — no discrepancy.', by: 'Ranjan Mahapatra' }],
  });
  [medical, ration, housing, pension].forEach(i => gaps1.push({ key: i.id, sector: i.sector, dept: i.dept, title: i.title, schemeId: i.schemeId, priority: i.priority, reason: i.reason, confidence: 'potential', missing: [], beneficiary: i.beneficiary }));
  visits.push(
    { id: 'VIS-0301', householdId: 'HH-0142', date: '2026-12-18', status: 'submitted', by: 'Lakshmi Naik', byRole: 'aww', interventionIds: ['INT-26-0103', 'INT-26-0101'], purpose: 'Document follow-up and child weight re-check', observations: 'Family at home. Child looked active; mother worried about appetite.', followUp: 'Help family apply for birth certificate; medical check urgently.', findings: { 'INT-26-0103': 'Birth certificate of Anjali not available; family will visit panchayat office.', 'INT-26-0101': 'Child weight re-measured: 11.2 kg. Referral shared with ANM.' } },
    { id: 'VIS-0302', householdId: 'HH-0142', date: '2026-12-24', status: 'planned', by: 'Lakshmi Naik', byRole: 'aww', interventionIds: ['INT-26-0103', 'INT-26-0105'], purpose: 'Birth certificate assistance and pension receipt check', observations: '', followUp: '', findings: {} },
  );
  tasks.push(
    { id: `T${tid++}`, title: 'Help Naik family get Anjali’s birth certificate', toRole: 'aww', householdId: 'HH-0142', interventionId: 'INT-26-0103', due: '2026-12-24', status: 'open', by: 'Bimal Dash', kind: 'docs' },
    { id: `T${tid++}`, title: 'Check pension receipt with Naik family', toRole: 'aww', householdId: 'HH-0142', interventionId: 'INT-26-0105', due: '2026-12-26', status: 'open', by: 'Rashmi Panda', kind: 'receipt' },
    { id: `T${tid++}`, title: 'Re-measure Aarav Naik and share result', toRole: 'aww', childId: 'CH-0142-A', householdId: 'HH-0142', interventionId: 'INT-26-0101', due: '2026-12-23', status: 'open', by: 'Rashmi Panda', kind: 'measure' },
  );

  // ---------- Hero 2: HH-0157 (Behera) — no assessment yet ----------
  households.push({
    id: 'HH-0157', centreId: 'C1', headName: 'Suresh Behera', guardianName: 'Gita Behera', guardianPhone: '97••••••08', address: 'Ward 7, Behind Primary School, Kansbahal', village: 'Kansbahal', hero: true,
    members: [
      { name: 'Gita Behera', relation: 'Mother / guardian', age: 26, gender: 'F', tags: ['Guardian'] }, { name: 'Suresh Behera', relation: 'Father (head of household)', age: 31, gender: 'M', tags: ['Seasonal migrant worker'] },
      { name: 'Rohan Behera', relation: 'Son', age: 2, gender: 'M', tags: ['Enrolled'], childId: 'CH-0157-A' }, { name: 'Pooja Behera', relation: 'Daughter', age: 4, gender: 'F', tags: ['Enrolled'], childId: 'CH-0157-B' },
    ],
    docs: [{ name: 'Ration card', status: 'missing', updated: '2026-11-28' }, { name: 'Bank passbook (masked)', status: 'available', ref: 'REF-••••7710', updated: '2026-11-28' }, { name: 'Birth certificates', status: 'available', ref: 'REF-••••2204', updated: '2026-11-28' }, { name: 'Income certificate', status: 'missing', updated: '2026-11-28' }],
  });
  children.push(buildChild('CH-0157-A', 'Rohan Behera', 'Boy', '2024-06-18', 'C1', 'HH-0157', { lastGap: 104, weightFactor: 0.78, low: true, imm: 'due', batch: 'IMP-2026-11', verified: false }));
  children.push(buildChild('CH-0157-B', 'Pooja Behera', 'Girl', '2022-09-02', 'C1', 'HH-0157', { lastGap: 20, imm: 'ok', verified: true }));
  tasks.push({ id: `T${tid++}`, title: 'Complete household assessment for Behera family (flagged child)', toRole: 'aww', householdId: 'HH-0157', childId: 'CH-0157-A', due: '2026-12-24', status: 'open', by: 'Pradeep Sahoo', kind: 'assessment' });

  // ---------- Generated households ----------
  const perCentre = 8;
  let hhNum = 200;
  const statusPlan = ['approved', 'approved', 'approved', 'forwarded', 'submitted', 'returned', 'none', 'none'] as const;
  for (const c of centres) {
    for (let k = 0; k < perCentre; k++) {
      hhNum++;
      const id = `HH-0${hhNum}`;
      const sn = pick(surnames), mom = pick(moms), dad = pick(dads);
      const nKids = between(1, 2);
      const income = pick([42000, 55000, 68000, 85000, 96000, 110000, 135000, 160000]);
      const houseType = pick(['kutcha', 'semi', 'semi', 'pucca', 'pucca']);
      const toilet = pick(['yes', 'yes', 'no']); const water = pick(['tap', 'handpump', 'handpump', 'open', 'far']);
      const rationCard = pick(['phh', 'phh', 'phh', 'member_missing', 'none']);
      const members: Member[] = [{ name: `${mom} ${sn}`, relation: 'Mother / guardian', age: between(22, 38), gender: 'F', tags: ['Guardian'] }, { name: `${dad} ${sn}`, relation: 'Father (head of household)', age: between(25, 45), gender: 'M', tags: [] }];
      const hasElder = R() > 0.7;
      if (hasElder) members.push({ name: `${pick(moms)} ${sn}`, relation: 'Grandmother', age: between(61, 78), gender: 'F', tags: ['Elderly'] });
      const hh: Household = { id, centreId: c.id, headName: `${dad} ${sn}`, guardianName: `${mom} ${sn}`, guardianPhone: `9${between(1, 9)}••••••${between(10, 99)}`, address: `Ward ${between(1, 9)}, ${c.village}`, village: c.village, members, income, houseType, toilet, water, rationCard, docs: [{ name: 'Ration card', status: rationCard === 'none' ? 'missing' : 'available', ref: rationCard === 'none' ? undefined : mask(), updated: '2026-10-05' }, { name: 'Bank passbook (masked)', status: pick(['available', 'available', 'missing'] as const), ref: mask(), updated: '2026-10-05' }, { name: 'Income certificate', status: pick(['available', 'expired', 'missing'] as const), ref: mask(), updated: '2026-03-02' }] };
      const kids: Child[] = [];
      for (let j = 0; j < nKids; j++) {
        const g = R() > 0.5 ? 'Girl' : 'Boy';
        const name = `${pick(g === 'Girl' ? girls : boys)} ${sn}`;
        const dob = addDays(DEMO_TODAY, -between(150, 2000));
        const unlucky = R() < 0.07;
        const kid = buildChild(`CH-${id.slice(3)}-${'AB'[j]}`, name, g, dob, c.id, id, { lastGap: R() < 0.05 ? between(80, 110) : between(5, 40), weightFactor: unlucky ? 0.8 : 1, low: unlucky, imm: R() < 0.2 ? 'due' : 'ok', attLow: R() < 0.03, verified: R() > 0.3, batch: pick(['IMP-2026-09', 'IMP-2026-10', 'IMP-2026-11']) });
        kids.push(kid); children.push(kid);
        members.push({ name, relation: g === 'Girl' ? 'Daughter' : 'Son', age: Math.floor(ageMonths(dob) / 12), gender: g === 'Girl' ? 'F' : 'M', tags: ['Enrolled'], childId: kid.id });
      }
      households.push(hh);
      const plan = statusPlan[(k + (c.id === 'C1' ? 0 : 1)) % statusPlan.length];
      if (plan === 'none') continue;
      const answers: Answers = { members: String(members.length), income: String(income), rationCard, elderly: hasElder ? '1' : '0', widowDisabled: hasElder && R() > 0.5 ? 'yes' : 'no', houseType, toilet, water, electricity: 'yes', immunisation: kids.some(x => x.immunisation.some(v => v.status === 'overdue')) ? 'no' : 'yes', lowWeight: kids.some(x => x.flag?.reason.startsWith('Latest weight')) ? 'yes' : 'no', birthCert: 'yes', bank: 'yes', incomeCert: 'yes' };
      const gaps = screen(answers, kids.map(x => ({ id: x.id, name: x.name, flagged: !!x.flag })), `${hh.headName.split(' ')[1]} household`).slice(0, 3);
      if (!gaps.length) continue;
      const asId = `AS-${id.slice(3)}`;
      hh.assessmentId = asId;
      const created = aD(-between(6, 60));
      const as: Assessment = { id: asId, householdId: id, status: plan, step: 3, ruleVersion: RULE_VERSION, gaps, answers, submittedBy: awwNameFor(c.id), submittedAt: created, notes: [] };
      if (plan === 'returned') as.notes.push({ by: lsNameFor(c.id), role: 'ls', at: aD(-2) + 'T14:20', action: 'Returned for correction', text: 'Please re-check the housing details and add the toilet status.' });
      if (plan === 'forwarded') as.notes.push({ by: lsNameFor(c.id), role: 'ls', at: aD(-2) + 'T14:20', action: 'Confirmed & forwarded', text: 'Verified with AWW.' });
      assessments.push(as);
      gaps.forEach((g, gi) => {
        intSeq++;
        const stage = plan === 'approved' ? pick([5, 6, 6, 7, 8, 10, 11, 12, 13, 13]) : plan === 'forwarded' ? 4 : 3;
        const cr = plan === 'approved' ? aD(-((OFFSET[stage] ?? 0) + between(1, 5) + (R() < 0.12 && stage >= 6 && stage <= 8 ? 14 : 0))) : aD(-between(1, 6));
        const flag: Flag | undefined = plan === 'returned' ? 'returned' : plan === 'approved' && stage === 7 && R() > 0.5 ? 'escalated' : plan === 'approved' && stage === 6 && R() > 0.85 ? 'on_hold' : undefined;
        const iv = buildIntervention({ id: `INT-26-0${intSeq}`, hh: id, centreId: c.id, childId: g.childId, beneficiary: g.beneficiary, schemeId: g.schemeId, title: g.title, reason: g.reason, priority: g.priority, urgent: g.urgent, stage, flag, created: cr, assessmentId: asId, elig: g.confidence === 'unknown' && stage < 6 ? 'unknown' : undefined });
        if (plan === 'forwarded' || plan === 'submitted' || plan === 'returned') iv.dueAt = addDays(cr, 26);
        interventions.push(iv); void gi;
      });
    }
  }

  // inspections for sampled+delivered
  interventions.filter(i => i.stage >= 11 && i.sampled && !inspections.some(x => x.interventionId === i.id)).forEach((i, idx) => {
    const done = i.stage >= 13;
    inspections.push({ id: `INS-${i.id.slice(-4)}`, interventionId: i.id, auditorId: 'p-auditor', status: done ? 'completed' : 'assigned', createdAt: addDays(i.createdAt, 19), dueAt: addDays(i.createdAt, 30),
      original: { delivered: i.delivery!.detail, date: i.delivery!.at, by: i.delivery!.by, evidence: i.delivery!.evidence },
      observed: done ? { delivered: i.delivery!.detail, date: addDays(i.delivery!.at, 6), notes: 'Observed at home; matches record.', matches: idx % 7 !== 0 } : undefined,
      discrepancies: done && idx % 7 === 0 ? ['Quantity observed differs from quantity recorded'] : [], corrective: done && idx % 7 === 0 ? [{ id: `CA-${i.id.slice(-4)}`, text: 'Department to re-issue short quantity and update record', status: 'open', assignedTo: offName(i.assignedOfficerId) }] : [],
      history: [{ at: addDays(i.createdAt, 19) + 'T09:00', text: 'Inspection assigned from sample.', by: 'System' }] });
    if (done && idx % 7 === 0) inspections[inspections.length - 1].observed!.notes = 'Quantity observed differs from quantity recorded.';
  });
  interventions.forEach(i => { const ins = inspections.find(x => x.interventionId === i.id); if (ins && i.stage >= 11 && !i.sampled) i.sampled = true; });

  // tasks for AWW C1: measurement due
  children.filter(c => c.centreId === 'C1' && c.measurements.length && daysBetween(c.measurements[c.measurements.length - 1].date, DEMO_TODAY) > 60 && !tasks.some(t => t.childId === c.id)).forEach(c =>
    tasks.push({ id: `T${tid++}`, title: `Measure height and weight — ${c.name}`, toRole: 'aww', childId: c.id, householdId: c.householdId, due: aD(between(0, 5)), status: 'open', by: 'Rashmi Panda', kind: 'measure' }));
  assessments.filter(a => a.status === 'returned' && households.find(h => h.id === a.householdId)!.centreId === 'C1').forEach(a =>
    tasks.push({ id: `T${tid++}`, title: 'Fix returned household assessment', toRole: 'aww', householdId: a.householdId, due: aD(2), status: 'open', by: 'Rashmi Panda', kind: 'assessment' }));
  tasks.push({ id: `T${tid++}`, title: 'Review remeasurement request: Rohan Behera', toRole: 'ls', childId: 'CH-0157-A', householdId: 'HH-0157', due: aD(3), status: 'open', by: 'System', kind: 'review' });

  // notices
  const N = (role: Notice['role'], title: string, body: string, type: string, link?: string, extra: Partial<Notice> = {}): Notice => ({ id: `N${Math.random().toString(36).slice(2, 8)}`, role, title, body, at: aD(-between(0, 4)) + 'T' + String(between(8, 17)).padStart(2, '0') + ':' + String(between(10, 50)), type, link, readBy: [], ...extra });
  const notices: Notice[] = [
    N('aww', 'Assessment returned for correction', 'Supervisor asked you to correct one household assessment.', 'returned', '/tasks'),
    N('aww', 'New task: Behera family assessment', 'Child flagged for follow-up in latest import. Please complete the household assessment.', 'assign', '/households/HH-0157'),
    N('aww', 'Deadline in 2 days', 'Birth certificate help for Naik family is due 24 Dec.', 'deadline', '/interventions/INT-26-0103'),
    N('aww', 'Pension receipt disputed', 'Naik family reports not receiving the pension. Please check on your next visit.', 'overdue', '/interventions/INT-26-0105'),
    N('ls', 'Assessments awaiting your review', 'New household assessments have been submitted by AWWs in your sector.', 'review', '/reviews'),
    N('ls', 'Child measurement overdue', 'Rohan Behera has not been measured for over 100 days.', 'overdue', '/children/CH-0157-A'),
    N('cdpo', 'Referrals waiting for approval', 'Supervisor-reviewed assessments are waiting for your approval.', 'review', '/approvals'),
    N('cdpo', 'Escalation: Ration card case overdue', 'INT-26-0103 passed its deadline and was escalated by the Food Supplies nodal officer.', 'escalation', '/interventions/INT-26-0103'),
    N('dswo', 'Import review needed', 'Mock import batch IMP-2026-11 has records requiring manual review.', 'review', '/imports'),
    N('dswo', 'Data quality alert', 'Some children have no verified enrolment date.', 'overdue', '/quality'),
    N('collector', 'Escalation summary ready', 'Open escalations are listed under Escalations.', 'escalation', '/escalations'),
    N('collector', 'Reinspection pending', 'One receipt dispute is being independently re-inspected.', 'review', '/audits'),
    ...(['health', 'food', 'housing', 'rural', 'water', 'social'] as DeptId[]).map(d => N('nodal', 'Incoming referrals', 'New approved referrals are waiting for allocation.', 'assign', '/referrals', { dept: d })),
    N('officer', 'New case allocated', 'A case has been allocated to you by your nodal officer.', 'assign', '/interventions', { dept: 'health' }),
    N('officer', 'Documents awaiting verification', 'One family has uploaded documents for review.', 'docs', '/verification', { dept: 'food' }),
    N('officer', 'Case reopened', 'Pension delivery was disputed by the family. Please re-check.', 'overdue', '/interventions/INT-26-0105', { dept: 'social' }),
    N('auditor', 'Re-inspection assigned', 'INT-26-0105 — receipt disputed by guardian.', 'assign', '/inspections/INS-0105'),
    N('guardian', 'Document needed', 'Please bring Anjali’s birth certificate (or tell us if you need help getting it).', 'docs', '/interventions/INT-26-0103', { householdId: 'HH-0142' }),
    N('guardian', 'We are looking into your pension', 'You told us the pension was not received. An independent officer will visit you.', 'update', '/interventions/INT-26-0105', { householdId: 'HH-0142' }),
    N('guardian', 'Aarav’s health check', 'A doctor will look at Aarav’s growth check. We will tell you the date.', 'update', '/interventions/INT-26-0101', { householdId: 'HH-0142' }),
    N('guardian', 'Welcome', 'Your Anganwadi worker will visit to complete your family details soon.', 'update', '/', { householdId: 'HH-0157' }),
    N('admin', 'Import connector status', 'All connectors are in SIMULATED mode. No live integration is active.', 'update', '/health'),
  ];

  const imports: ImportBatch[] = [
    { id: 'IMP-2026-11', file: 'poshan_tracker_export_nov2026_SUNDARGARH.csv', source: 'Mock Poshan Tracker import', at: '2026-11-28T10:12', by: 'Pradeep Sahoo', rows: children.length + 6, imported: children.length, duplicates: 3, missingId: 2, conflicts: 1, status: 'review', mock: true },
    { id: 'IMP-2026-10', file: 'poshan_tracker_export_oct2026_SUNDARGARH.csv', source: 'Mock Poshan Tracker import', at: '2026-10-30T09:40', by: 'Pradeep Sahoo', rows: 118, imported: 112, duplicates: 4, missingId: 2, conflicts: 0, status: 'completed', mock: true },
    { id: 'IMP-2026-09', file: 'poshan_tracker_export_sep2026_SUNDARGARH.csv', source: 'Mock Poshan Tracker import', at: '2026-09-29T11:05', by: 'Pradeep Sahoo', rows: 104, imported: 103, duplicates: 1, missingId: 0, conflicts: 0, status: 'completed', mock: true },
  ];
  const issues: ImportIssue[] = [
    { id: 'ISS-1', batch: 'IMP-2026-11', type: 'duplicate', record: 'Anjali Dehury (DOB 12/03/2024)', detail: 'Same name and date of birth appear at AWC Birkera-1 and AWC Birkera-2.', status: 'open' },
    { id: 'ISS-2', batch: 'IMP-2026-11', type: 'duplicate', record: 'Bablu Majhi (DOB 02/11/2022)', detail: 'Possible duplicate across two import rows.', status: 'open' },
    { id: 'ISS-3', batch: 'IMP-2026-11', type: 'duplicate', record: 'Raju Munda (DOB 20/01/2023)', detail: 'Two guardian names for same child.', status: 'open' },
    { id: 'ISS-4', batch: 'IMP-2026-11', type: 'missing_id', record: 'Row 41 — Puja (surname missing)', detail: 'No beneficiary identifier in row. Cannot match to household.', status: 'open' },
    { id: 'ISS-5', batch: 'IMP-2026-11', type: 'missing_id', record: 'Row 88 — Child at AWC Hemgir-2', detail: 'Missing identifier; matched by name only (low confidence).', status: 'open' },
    { id: 'ISS-6', batch: 'IMP-2026-11', type: 'conflict', record: 'Santosh Patra', detail: 'Weight in import (11.0 kg) conflicts with local measurement (13.1 kg) taken 3 days earlier.', status: 'open' },
    { id: 'ISS-7', batch: 'IMP-2026-10', type: 'duplicate', record: 'Sneha Tirkey', detail: 'Merged with existing record.', status: 'resolved', resolution: 'Merged duplicate; kept earliest enrolment date.' },
  ];
  const escalations = [
    { id: 'ESC-1', interventionId: 'INT-26-0103', title: 'Ration card inclusion overdue (birth certificate pending)', dept: 'food' as DeptId, raisedBy: 'Bimal Dash', raisedRole: 'nodal' as const, at: '2026-12-15', status: 'open' as const, severity: 'high' as const, note: 'Family unable to get birth certificate; needs registrar help.', responses: [] },
    { id: 'ESC-2', title: 'Slow sanction turnaround — Housing block office', dept: 'housing' as DeptId, raisedBy: 'Sunita Mohanty', raisedRole: 'cdpo' as const, at: '2026-12-10', status: 'open' as const, severity: 'medium' as const, note: 'Average sanction time exceeds pilot target in Sundargarh Sadar.', responses: [{ by: 'Suresh Pattnaik', at: '2026-12-12', text: 'Pending site-engineer visits; will clear by 30 Dec.' }] },
    { id: 'ESC-3', title: 'Water supply surveys delayed in Birkera', dept: 'water' as DeptId, raisedBy: 'Pradeep Sahoo', raisedRole: 'dswo' as const, at: '2026-12-01', status: 'resolved' as const, severity: 'low' as const, note: 'Survey team shortage.', responses: [{ by: 'Gopal Meher', at: '2026-12-05', text: 'Additional engineer deputed.' }] },
  ];
  const logs = [
    { id: 'L1', at: '2026-12-20T10:02', actor: 'Pradeep Sahoo', role: 'DSWO', action: 'Reviewed import batch', target: 'IMP-2026-11' },
    { id: 'L2', at: '2026-12-18T16:40', actor: 'Lakshmi Naik', role: 'AWW', action: 'Submitted visit record', target: 'VIS-0301' },
    { id: 'L3', at: '2026-12-15T16:20', actor: 'Bimal Dash', role: 'Nodal Officer', action: 'Escalated case', target: 'INT-26-0103' },
    { id: 'L4', at: '2026-12-14T17:41', actor: 'Sabita Naik', role: 'Guardian', action: 'Disputed benefit receipt', target: 'INT-26-0105' },
    { id: 'L5', at: '2026-12-12T11:00', actor: 'Tapan Kar', role: 'Tech Admin', action: 'Updated configuration', target: 'Pilot timeline parameters' },
  ];
  return {
    v: STATE_VERSION, children, households, assessments, interventions, tasks, visits, notices, imports, issues, inspections, escalations, logs, corrections: [
      { id: 'COR-1', childId: 'CH-0142-C', field: 'Date of birth', oldValue: '21/08/2021', newValue: '21/08/2020', reason: 'Guardian showed older birth record', status: 'pending', by: 'Lakshmi Naik', at: '2026-12-17' },
    ], config: defaultConfig, seq: 1,
    accounts: personas.map(p => ({ id: p.id, name: p.name, role: p.role, active: true, jurisdiction: p.scope })),
    coordination: [{ id: 'CO-1', by: 'Sunita Mohanty', text: 'Joint review of Housing and Rural Development toilet/house cases in Kansbahal.', at: '2026-12-08', status: 'open', dept: 'housing' }],
    reportRequests: [],
  };
}
export { sectorDept };
