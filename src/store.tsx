import { useSyncExternalStore } from 'react';
import type { Answers, AppState, Child, DeptId, Gap, ImportBatch, Intervention, Inspection, Persona, RoleId, Task, Visit, Flag } from './types';
import { STATE_VERSION, buildIntervention, buildSeed } from './data/seed';
import { personas, roleMeta, officersOf, schemeById, centres, RULE_VERSION } from './data/ref';
import { addDays, nowIso, today, daysBetween, ageMonths, expectedWeight } from './util';

const KEY = 'iahw-demo-state-v' + STATE_VERSION;
function load(): AppState {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === STATE_VERSION) return s; } catch { /* ignore */ }
  return buildSeed();
}
let state: AppState = load();
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full */ } };
export function mutate(fn: (s: AppState) => void) { const next = structuredClone(state); fn(next); state = next; persist(); emit(); }
export function useApp(): AppState { return useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => state); }
export function getState() { return state; }
export function resetDemo() { state = buildSeed(); persist(); emit(); ui = { ...ui, onboarded: {}, scope: 'all' }; saveUi(); }

// ---------- UI / session store ----------
export interface UiState {
  personaId: string | null; onboarded: Record<string, boolean>; scope: string; sidebarCollapsed: boolean;
  prefs: { font: 'standard' | 'large' | 'xl'; theme: 'light' | 'dark' | 'system'; contrast: boolean; motion: boolean; lang: 'en' | 'or' | 'hi'; labels: boolean };
  notifPrefs: { inapp: boolean; sms: boolean; push: boolean }; offline: boolean; tourOpen: boolean;
}
const UIKEY = 'iahw-ui-v3';
const defaultUi: UiState = { personaId: null, onboarded: {}, scope: 'all', sidebarCollapsed: false, prefs: { font: 'standard', theme: 'light', contrast: false, motion: false, lang: 'en', labels: false }, notifPrefs: { inapp: true, sms: true, push: false }, offline: false, tourOpen: false };
let ui: UiState = (() => { try { return { ...defaultUi, ...JSON.parse(localStorage.getItem(UIKEY) || '{}'), tourOpen: false }; } catch { return defaultUi; } })();
const usubs = new Set<() => void>();
const saveUi = () => { try { localStorage.setItem(UIKEY, JSON.stringify(ui)); } catch { /* */ } usubs.forEach(f => f()); };
export function setUi(p: Partial<UiState>) { ui = { ...ui, ...p }; saveUi(); }
export function setPrefs(p: Partial<UiState['prefs']>) { ui = { ...ui, prefs: { ...ui.prefs, ...p } }; saveUi(); }
export function useUi(): UiState { return useSyncExternalStore(f => { usubs.add(f); return () => usubs.delete(f); }, () => ui); }
export function usePersona(): Persona | null { const u = useUi(); return personas.find(p => p.id === u.personaId) ?? null; }

// ---------- helpers ----------
type S = AppState;
const who = (p: Persona) => ({ name: p.name, role: roleMeta[p.role].short });
function ev(i: Intervention, p: Persona | { name: string; role: string }, text: string, kind: 'system' | 'action' | 'verify' | 'issue' | 'done', stage?: number, evidence?: string) {
  const w = 'id' in p ? who(p as Persona) : (p as { name: string; role: string });
  i.timeline.push({ at: nowIso(), actor: w.name, role: w.role, text, kind, stage, evidence });
}
function note(s: S, n: { role: RoleId; title: string; body: string; type: string; link?: string; userId?: string; dept?: DeptId; householdId?: string }) {
  s.notices.unshift({ ...n, id: 'N' + s.seq++, at: nowIso(), readBy: [] });
}
function log(s: S, p: Persona, action: string, target: string) { s.logs.unshift({ id: 'L' + s.seq++, at: nowIso(), actor: p.name, role: roleMeta[p.role].short, action, target }); }
const hhOf = (s: S, id: string) => s.households.find(h => h.id === id)!;
const centreOfHh = (s: S, id: string) => hhOf(s, id).centreId;
const docOk = (st: string) => st === 'verified' || st === 'na';
export const isClosed = (i: Intervention) => i.stage >= 13 || i.flag === 'not_eligible';
export const isOverdue = (i: Intervention) => !isClosed(i) && i.dueAt < today();
const newTask = (s: S, t: Omit<Task, 'id' | 'status'>) => s.tasks.unshift({ ...t, id: 'T' + s.seq++, status: 'open' });
const intsOf = (s: S, asId: string) => s.interventions.filter(i => i.assessmentId === asId);

// ---------- assessment flow ----------
export function saveAssessment(p: Persona, hhId: string, answers: Answers, gaps: Gap[], step: number, submit: boolean) {
  mutate(s => {
    const hh = hhOf(s, hhId);
    let as = s.assessments.find(a => a.id === hh.assessmentId);
    const resub = !!as && as.status === 'returned';
    if (!as) { as = { id: 'AS-' + hhId.slice(3), householdId: hhId, status: 'draft', answers, step, gaps: [], notes: [], ruleVersion: RULE_VERSION }; s.assessments.push(as); hh.assessmentId = as.id; }
    as.answers = answers; as.step = step;
    if (!submit) { if (as.status !== 'returned') as.status = 'draft'; log(s, p, 'Saved assessment draft', hhId); return; }
    as.gaps = gaps; as.status = 'submitted'; as.submittedBy = p.name; as.submittedAt = today(); as.ruleVersion = RULE_VERSION;
    as.notes.push({ by: p.name, role: p.role, at: nowIso(), action: resub ? 'Resubmitted' : 'Submitted', text: resub ? 'Corrections made and resubmitted for review.' : 'Household assessment submitted for supervisor review.' });
    const mine = intsOf(s, as.id);
    gaps.forEach(g => {
      const ex = mine.find(i => i.schemeId === g.schemeId);
      if (ex) { ex.reason = g.reason; ex.priority = g.priority; ex.flag = ex.flag === 'returned' || ex.flag === 'clarification' ? undefined : ex.flag; ex.stage = Math.min(ex.stage, 3) || 3; ev(ex, p, resub ? 'Assessment corrected and resubmitted for supervisor review.' : 'Assessment updated and resubmitted.', 'action', 2); }
      else {
        const iv = buildIntervention({ id: 'INT-26-' + (1000 + s.seq++), hh: hhId, centreId: hh.centreId, childId: g.childId, beneficiary: g.beneficiary, schemeId: g.schemeId, title: g.title, reason: g.reason, priority: g.priority, urgent: g.urgent, stage: 3, created: today(), assessmentId: as!.id, elig: g.confidence === 'unknown' ? 'unknown' : 'potential', missing: g.missing });
        iv.timeline[1].actor = p.name; iv.dueAt = g.urgent ? addDays(today(), 1) : addDays(today(), s.config.overallDays);
        iv.deadlines = { eligibility: addDays(today(), s.config.sla.eligibility), documents: addDays(today(), s.config.sla.documents), verification: addDays(today(), s.config.sla.verification), delivery: addDays(today(), s.config.sla.delivery), receipt: addDays(today(), s.config.sla.receipt), revalidation: iv.deadlines.revalidation };
        s.interventions.push(iv);
      }
    });
    s.interventions = s.interventions.filter(i => !(i.assessmentId === as!.id && i.stage <= 3 && !gaps.some(g => g.schemeId === i.schemeId)));
    s.tasks.filter(t => t.kind === 'assessment' && t.householdId === hhId && t.status === 'open').forEach(t => (t.status = 'done'));
    newTask(s, { title: `Review assessment — ${hh.guardianName} household`, toRole: 'ls', householdId: hhId, due: addDays(today(), 3), by: p.name, kind: 'review' });
    note(s, { role: 'ls', title: 'Assessment awaiting your review', body: `${gaps.length} possible welfare gap(s) recorded for a household at ${centres.find(c => c.id === hh.centreId)?.name}.`, type: 'review', link: '/reviews' });
    log(s, p, 'Submitted household assessment', hhId);
  });
}
export function lsReview(p: Persona, asId: string, action: 'forward' | 'return', text: string) {
  mutate(s => {
    const as = s.assessments.find(a => a.id === asId)!; const hh = hhOf(s, as.householdId);
    const ints = intsOf(s, asId).filter(i => i.stage === 3);
    if (action === 'forward') {
      as.status = 'forwarded';
      ints.forEach(i => { i.stage = 4; i.flag = undefined; ev(i, p, 'Assessment reviewed, confirmed and forwarded to CDPO.' + (text ? ` Note: ${text}` : ''), 'verify', 3); });
      as.notes.push({ by: p.name, role: p.role, at: nowIso(), action: 'Confirmed & forwarded', text: text || 'Details verified.' });
      note(s, { role: 'cdpo', title: 'Referrals waiting for approval', body: `${ints.length} case(s) were reviewed by the Lady Supervisor and forwarded.`, type: 'review', link: '/approvals' });
      note(s, { role: 'aww', title: 'Assessment forwarded', body: `Your assessment for ${hh.guardianName} household was confirmed by the supervisor.`, type: 'update', link: '/households/' + hh.id });
    } else {
      as.status = 'returned';
      ints.forEach(i => { i.flag = 'returned'; ev(i, p, `Returned for correction: ${text}`, 'issue', 3); });
      as.notes.push({ by: p.name, role: p.role, at: nowIso(), action: 'Returned for correction', text });
      newTask(s, { title: 'Fix returned household assessment', toRole: 'aww', householdId: hh.id, due: addDays(today(), 3), by: p.name, kind: 'assessment' });
      note(s, { role: 'aww', title: 'Assessment returned for correction', body: text, type: 'returned', link: '/households/' + hh.id + '/assess' });
    }
    s.tasks.filter(t => t.kind === 'review' && t.householdId === hh.id && t.toRole === 'ls' && t.status === 'open').forEach(t => (t.status = 'done'));
    log(s, p, action === 'forward' ? 'Forwarded assessment to CDPO' : 'Returned assessment for correction', asId);
  });
}
export function cdpoDecide(p: Persona, asId: string, routes: Record<string, { route: boolean; dept: DeptId }>, text: string) {
  mutate(s => {
    const as = s.assessments.find(a => a.id === asId)!; const hh = hhOf(s, as.householdId);
    let routed = 0, held = 0;
    intsOf(s, asId).filter(i => i.stage === 4).forEach(i => {
      const r = routes[i.id] ?? { route: true, dept: i.dept };
      if (r.route) {
        if (r.dept !== i.dept) { ev(i, p, `Department changed from ${i.dept} to ${r.dept} at routing.`, 'action'); i.dept = r.dept; }
        i.stage = 5; i.flag = undefined; routed++;
        ev(i, p, `Referral approved and routed to ${r.dept} department.` + (text ? ` Note: ${text}` : ''), 'verify', 4);
        note(s, { role: 'nodal', dept: i.dept, title: 'New referral to allocate', body: `${i.title} — ${schemeById(i.schemeId)?.sector ?? ''} (${i.priority}${i.urgent ? ', URGENT' : ''}).`, type: 'assign', link: '/referrals' });
        note(s, { role: 'guardian', householdId: hh.id, title: 'Your request is moving ahead', body: `We have sent your request for “${i.title}” to the department.`, type: 'update', link: '/interventions/' + i.id });
      } else { i.flag = 'clarification'; i.stage = 3; held++; ev(i, p, `Further verification requested: ${text || 'details needed'}`, 'issue', 4); }
    });
    as.status = routed ? 'approved' : 'submitted';
    as.notes.push({ by: p.name, role: p.role, at: nowIso(), action: routed ? 'Approved & routed' : 'Further verification requested', text: text || (routed ? 'Routed to departments.' : 'Please verify again.') });
    if (held) note(s, { role: 'ls', title: 'Further verification requested', body: `CDPO asked for more verification on ${held} case(s).`, type: 'returned', link: '/reviews' });
    log(s, p, `Approved/routed ${routed} intervention(s)`, asId);
  });
}

// ---------- department flow ----------
export function nodalAssign(p: Persona, id: string, officerId: string, text: string) {
  mutate(s => {
    const i = s.interventions.find(x => x.id === id)!; const off = personas.find(x => x.id === officerId)!;
    i.assignedOfficerId = officerId; i.stage = 6; i.eligibility.status = 'pending_verification';
    ev(i, p, `Case allocated to ${off.name} (${off.title}).` + (text ? ` Note: ${text}` : ''), 'action', 5);
    note(s, { role: 'officer', userId: officerId, dept: i.dept, title: 'New case allocated', body: `${i.id}: ${i.title}${i.urgent ? ' — URGENT' : ''}`, type: 'assign', link: '/interventions/' + id });
    note(s, { role: 'guardian', householdId: i.householdId, title: 'An officer has been assigned', body: `${off.name} will check your request for “${i.title}”.`, type: 'update', link: '/interventions/' + id });
    log(s, p, 'Allocated case', `${id} → ${off.name}`);
  });
}
export function reassign(p: Persona, id: string, officerId: string) { nodalAssign(p, id, officerId, 'Reassigned'); }
export function officerEligibility(p: Persona, id: string, result: 'eligible' | 'not_eligible' | 'missing_info', text: string) {
  mutate(s => {
    const i = s.interventions.find(x => x.id === id)!;
    i.eligibility.lastChecked = today(); i.eligibility.ruleVersion = RULE_VERSION; i.decisionNote = text;
    if (result === 'not_eligible') {
      i.eligibility.status = 'verified_not_eligible'; i.flag = 'not_eligible'; i.stage = 8;
      ev(i, p, `Officially verified NOT eligible. Reason: ${text}`, 'issue', 6);
      note(s, { role: 'guardian', householdId: i.householdId, title: 'Update on your request', body: `For “${i.title}”: you do not qualify under current rules. Reason: ${text}. You can ask for help if you disagree.`, type: 'update', link: '/interventions/' + id });
    } else if (result === 'missing_info') {
      i.flag = 'clarification'; i.eligibility.status = 'missing_info'; i.eligibility.missing = [text];
      ev(i, p, `More information needed: ${text}`, 'issue', 6);
      newTask(s, { title: `Provide information: ${text}`, toRole: 'aww', householdId: i.householdId, interventionId: id, due: addDays(today(), 5), by: p.name, kind: 'follow' });
      note(s, { role: 'guardian', householdId: i.householdId, title: 'We need a little more information', body: text, type: 'docs', link: '/interventions/' + id });
    } else {
      i.flag = i.flag === 'clarification' ? undefined : i.flag;
      const pending = i.documents.filter(d => !docOk(d.status));
      if (pending.length) {
        i.stage = 7; i.eligibility.status = 'missing_info'; i.eligibility.missing = pending.map(d => d.name);
        ev(i, p, `Eligibility checked — criteria appear met. Documents required before decision: ${pending.map(d => d.name).join(', ')}.`, 'verify', 6);
        const miss = pending.filter(d => d.status === 'missing');
        if (miss.length) { newTask(s, { title: `Collect documents: ${miss.map(d => d.name).join(', ')}`, toRole: 'aww', householdId: i.householdId, interventionId: id, due: addDays(today(), 7), by: p.name, kind: 'docs' }); note(s, { role: 'guardian', householdId: i.householdId, title: 'Documents needed', body: `For “${i.title}” please give: ${miss.map(d => d.name).join(', ')}.`, type: 'docs', link: '/interventions/' + id }); }
      } else { i.stage = 8; i.eligibility.status = 'verified_eligible'; i.eligibility.missing = []; ev(i, p, 'Eligibility checked and documents verified. Ready for official decision.', 'verify', 6); }
    }
    log(s, p, `Eligibility check: ${result}`, id);
  });
}
export function verifyDoc(p: Persona, id: string, docId: string, ok: boolean, text: string) {
  mutate(s => {
    const i = s.interventions.find(x => x.id === id)!; const d = i.documents.find(x => x.id === docId)!;
    d.status = ok ? 'verified' : 'missing'; d.updated = today(); d.by = p.name;
    if (!ok) d.ref = undefined;
    ev(i, p, ok ? `Document verified: ${d.name}` : `Document rejected: ${d.name}. ${text}`, ok ? 'verify' : 'issue', 7);
    if (!ok) note(s, { role: 'guardian', householdId: i.householdId, title: 'Please submit this document again', body: `${d.name}: ${text || 'The copy could not be accepted.'}`, type: 'docs', link: '/interventions/' + id });
    if (i.stage === 7 && i.documents.every(x => docOk(x.status))) { i.stage = 8; i.eligibility.status = 'verified_eligible'; i.eligibility.missing = []; ev(i, { name: 'System', role: 'System' }, 'All required documents verified — ready for official decision.', 'system', 7); }
    log(s, p, ok ? 'Verified document' : 'Rejected document', `${id}/${d.name}`);
  });
}
export function uploadDoc(p: Persona, id: string, docId: string, ref: string) {
  mutate(s => {
    const i = s.interventions.find(x => x.id === id)!; const d = i.documents.find(x => x.id === docId)!;
    d.status = 'review'; d.ref = 'REF-••••' + (ref.replace(/\D/g, '').slice(-4) || '0000'); d.updated = today(); d.by = p.name;
    ev(i, p, `Document uploaded for review: ${d.name} (reference masked).`, 'action', 7, 'UPL-' + d.id);
    if (i.assignedOfficerId) note(s, { role: 'officer', userId: i.assignedOfficerId, dept: i.dept, title: 'Document awaiting verification', body: `${i.id}: ${d.name}`, type: 'docs', link: '/interventions/' + id });
    log(s, p, 'Uploaded document', `${id}/${d.name}`);
  });
}
export function respondClarification(p: Persona, id: string, text: string) {
  mutate(s => {
    const i = s.interventions.find(x => x.id === id)!; if (i.flag === 'clarification') i.flag = undefined;
    i.eligibility.missing = []; ev(i, p, `Information provided: ${text}`, 'action');
    if (i.assignedOfficerId) note(s, { role: 'officer', userId: i.assignedOfficerId, dept: i.dept, title: 'Information provided', body: `${i.id}: ${text}`, type: 'docs', link: '/interventions/' + id });
    s.tasks.filter(t => t.interventionId === id && t.kind === 'follow' && t.status === 'open').forEach(t => (t.status = 'done'));
    log(s, p, 'Provided clarification', id);
  });
}
export function officerSanction(p: Persona, id: string, text: string) {
  mutate(s => {
    const i = s.interventions.find(x => x.id === id)!; i.stage = 10; i.eligibility.status = 'approved'; i.decisionNote = text;
    ev(i, p, `Official decision: eligible. Approved / sanctioned.${text ? ' ' + text : ''}`, 'done', 8);
    ev(i, p, 'Sanction recorded — benefit or service delivery is next.', 'system', 9);
    note(s, { role: 'guardian', householdId: i.householdId, title: 'Good news — approved', body: `“${i.title}” has been approved. Delivery will follow.`, type: 'update', link: '/interventions/' + id });
    log(s, p, 'Recorded sanction', id);
  });
}
export function officerDeliver(p: Persona, id: string, detail: string, evidence: string) {
  mutate(s => {
    const i = s.interventions.find(x => x.id === id)!; const redo = i.flag === 'reopened';
    i.delivery = { by: p.name, at: today(), detail, evidence: evidence || 'EVD-' + id.slice(-4) }; i.stage = 11; i.flag = undefined; i.receipt = { status: 'pending' };
    ev(i, p, `${redo ? 'Re-delivery' : 'Delivery'} reported by department: ${detail}`, 'done', 10, i.delivery.evidence);
    ev(i, { name: 'System', role: 'System' }, 'Independent receipt confirmation requested from guardian / authorised checker.', 'system', 11);
    const hh = hhOf(s, i.householdId);
    note(s, { role: 'guardian', householdId: i.householdId, title: 'Please confirm you received it', body: `For “${i.title}”: tell us if you received it. This keeps the process honest.`, type: 'update', link: '/interventions/' + id });
    newTask(s, { title: `Receipt check: ${i.title} — ${hh.guardianName}`, toRole: 'aww', householdId: i.householdId, interventionId: id, due: addDays(today(), 5), by: p.name, kind: 'receipt' });
    if (i.sampled || redo) {
      const ex = s.inspections.find(x => x.interventionId === id);
      if (ex) { ex.status = 'assigned'; ex.original = { delivered: detail, date: today(), by: p.name, evidence: i.delivery.evidence }; ex.history.push({ at: nowIso(), text: 'New delivery recorded; inspection re-assigned.', by: p.name }); }
      else s.inspections.push({ id: 'INS-' + id.slice(-4), interventionId: id, auditorId: 'p-auditor', status: 'assigned', createdAt: today(), dueAt: addDays(today(), 10), original: { delivered: detail, date: today(), by: p.name, evidence: i.delivery.evidence }, discrepancies: [], corrective: [], history: [{ at: nowIso(), text: 'Inspection assigned from sample.', by: 'System' }] });
      note(s, { role: 'auditor', title: 'Inspection assigned', body: `${id} — ${i.title}`, type: 'assign', link: '/inspections/INS-' + id.slice(-4) });
    }
    log(s, p, 'Recorded delivery', id);
  });
}
export function confirmReceipt(p: Persona, id: string, ok: boolean, text: string) {
  mutate(s => {
    const i = s.interventions.find(x => x.id === id)!; const byTxt = p.role === 'guardian' ? `${p.name} (guardian)` : `${p.name} (${roleMeta[p.role].short}, checker)`;
    if (ok) {
      i.receipt = { status: 'confirmed', by: byTxt, at: today(), note: text };
      ev(i, p, `Receipt confirmed by ${p.role === 'guardian' ? 'guardian' : 'authorised checker'}.${text ? ' ' + text : ''}`, 'verify', 11);
      const ins = s.inspections.find(x => x.interventionId === id);
      if (i.sampled && ins && ins.status !== 'completed') { i.stage = 12; ev(i, { name: 'System', role: 'System' }, 'Awaiting independent audit inspection before closure.', 'system', 12); }
      else { i.stage = 13; i.eligibility.status = 'received'; i.auditDone = true; ev(i, { name: 'System', role: 'System' }, 'Verified closure — all closure conditions met.', 'done', 13); }
      note(s, { role: 'officer', userId: i.assignedOfficerId, dept: i.dept, title: 'Receipt confirmed', body: `${i.id} receipt confirmed.`, type: 'update', link: '/interventions/' + id });
    } else {
      i.receipt = { status: 'disputed', by: byTxt, at: today(), note: text }; i.flag = 'reopened'; i.stage = 10;
      ev(i, p, `Receipt DISPUTED: ${text || 'benefit not received'}. Case reopened; earlier history preserved.`, 'issue', 11);
      const ex = s.inspections.find(x => x.interventionId === id);
      if (ex) { ex.status = 'reinspect'; ex.history.push({ at: nowIso(), text: 'Re-inspection requested after receipt dispute.', by: p.name }); }
      else s.inspections.push({ id: 'INS-' + id.slice(-4), interventionId: id, auditorId: 'p-auditor', status: 'reinspect', createdAt: today(), dueAt: addDays(today(), 10), original: { delivered: i.delivery?.detail ?? '', date: i.delivery?.at ?? today(), by: i.delivery?.by ?? '', evidence: i.delivery?.evidence ?? '' }, discrepancies: [], corrective: [], history: [{ at: nowIso(), text: 'Inspection created after receipt dispute.', by: 'System' }] });
      i.sampled = true;
      note(s, { role: 'auditor', title: 'Re-inspection assigned', body: `${id} — receipt disputed by family.`, type: 'assign', link: '/inspections/INS-' + id.slice(-4) });
      note(s, { role: 'officer', userId: i.assignedOfficerId, dept: i.dept, title: 'Case reopened — receipt disputed', body: `${i.id}: family reports non-receipt.`, type: 'overdue', link: '/interventions/' + id });
      note(s, { role: 'nodal', dept: i.dept, title: 'Receipt disputed', body: `${i.id} reopened.`, type: 'overdue', link: '/interventions/' + id });
      note(s, { role: 'cdpo', title: 'Benefit receipt disputed', body: `${i.id} was reopened after the family disputed delivery.`, type: 'escalation', link: '/interventions/' + id });
      note(s, { role: 'guardian', householdId: i.householdId, title: 'We are looking into this', body: 'Thank you for telling us. An independent officer will check and visit you.', type: 'update', link: '/interventions/' + id });
    }
    s.tasks.filter(t => t.interventionId === id && t.kind === 'receipt' && t.status === 'open').forEach(t => (t.status = 'done'));
    log(s, p, ok ? 'Confirmed receipt' : 'Disputed receipt', id);
  });
}
export function auditComplete(p: Persona, insId: string, obs: { delivered: string; date: string; notes: string; matches: boolean }, disc: string[], corrective: string[], recommendation: string) {
  mutate(s => {
    const ins = s.inspections.find(x => x.id === insId)!; const i = s.interventions.find(x => x.id === ins.interventionId)!;
    ins.observed = obs; ins.status = 'completed'; ins.discrepancies = disc; ins.recommendation = recommendation;
    corrective.forEach((t, k) => ins.corrective.push({ id: `CA-${insId.slice(-4)}-${ins.corrective.length + k + 1}`, text: t, status: 'open', assignedTo: personas.find(x => x.id === i.assignedOfficerId)?.name ?? 'Department officer' }));
    ins.history.push({ at: nowIso(), text: obs.matches && !disc.length ? 'Inspection completed — matches recorded delivery.' : `Inspection completed — ${disc.length || 1} discrepancy(ies) recorded.`, by: p.name });
    ev(i, p, `Independent inspection: ${obs.matches && !disc.length ? 'observation matches department record.' : 'DISCREPANCY — ' + (disc.join('; ') || obs.notes)}`, obs.matches && !disc.length ? 'verify' : 'issue', 12);
    if (obs.matches && !disc.length) {
      if (i.stage === 12 || (i.stage === 11 && i.receipt?.status === 'confirmed')) { i.stage = 13; i.auditDone = true; i.eligibility.status = 'received'; ev(i, { name: 'System', role: 'System' }, 'Verified closure — all closure conditions met.', 'done', 13); }
      else if (i.stage === 10 && i.flag === 'reopened') { i.stage = 11; i.flag = undefined; i.receipt = { status: 'pending' }; ev(i, { name: 'System', role: 'System' }, 'Independent observation matches delivery. Guardian asked to re-confirm receipt.', 'system', 11); note(s, { role: 'guardian', householdId: i.householdId, title: 'Please confirm again', body: `An officer saw that “${i.title}” was delivered. Please confirm if you now have it.`, type: 'update', link: '/interventions/' + i.id }); }
    } else {
      i.flag = 'reopened'; i.stage = 10; i.receipt = { status: 'disputed', by: i.receipt?.by, at: today(), note: 'Independent inspection found a discrepancy.' };
      note(s, { role: 'officer', userId: i.assignedOfficerId, dept: i.dept, title: 'Audit discrepancy — corrective action needed', body: `${i.id}: ${disc.join('; ') || obs.notes}`, type: 'overdue', link: '/interventions/' + i.id });
      note(s, { role: 'nodal', dept: i.dept, title: 'Audit discrepancy', body: `${i.id}: corrective actions raised.`, type: 'escalation', link: '/interventions/' + i.id });
    }
    log(s, p, 'Completed inspection', insId);
  });
}
export function requestReinspect(p: Persona, insId: string) { mutate(s => { const x = s.inspections.find(i => i.id === insId)!; x.status = 'reinspect'; x.history.push({ at: nowIso(), text: 'Re-inspection requested.', by: p.name }); log(s, p, 'Requested re-inspection', insId); }); }
export function doCorrective(p: Persona, insId: string, caId: string) { mutate(s => { const x = s.inspections.find(i => i.id === insId)!; const c = x.corrective.find(k => k.id === caId)!; c.status = 'done'; x.history.push({ at: nowIso(), text: `Corrective action completed: ${c.text}`, by: p.name }); log(s, p, 'Completed corrective action', caId); }); }

// ---------- case controls ----------
export function setFlag(p: Persona, id: string, flag: Flag | undefined, text: string) {
  mutate(s => { const i = s.interventions.find(x => x.id === id)!; i.flag = flag; ev(i, p, flag ? `Marked “${flag.replace('_', ' ')}”: ${text}` : `Case resumed. ${text}`, flag ? 'issue' : 'action'); log(s, p, flag ? `Flag: ${flag}` : 'Resumed case', id); });
}
export function escalate(p: Persona, id: string | undefined, title: string, text: string, severity: 'high' | 'medium' | 'low', dept?: DeptId) {
  mutate(s => {
    const i = id ? s.interventions.find(x => x.id === id) : undefined;
    s.escalations.unshift({ id: 'ESC-' + s.seq++, interventionId: id, title, dept: dept ?? i?.dept, raisedBy: p.name, raisedRole: p.role, at: today(), status: 'open', severity, note: text, responses: [] });
    if (i) { i.flag = 'escalated'; ev(i, p, `Escalated: ${text}`, 'issue'); }
    const up: RoleId[] = p.role === 'officer' ? ['nodal'] : p.role === 'nodal' ? ['cdpo'] : p.role === 'cdpo' ? ['dswo'] : ['collector'];
    up.forEach(r => note(s, { role: r, dept: r === 'nodal' ? (dept ?? i?.dept) : undefined, title: 'New escalation', body: `${title} (raised by ${p.name})`, type: 'escalation', link: '/escalations' }));
    if (p.role !== 'collector') note(s, { role: 'collector', title: 'New escalation', body: title, type: 'escalation', link: '/escalations' });
    log(s, p, 'Raised escalation', id ?? title);
  });
}
export function respondEscalation(p: Persona, id: string, text: string, resolve: boolean) {
  mutate(s => { const e = s.escalations.find(x => x.id === id)!; e.responses.push({ by: p.name, at: today(), text }); if (resolve) { e.status = 'resolved'; const i = s.interventions.find(x => x.id === e.interventionId); if (i && i.flag === 'escalated') { i.flag = undefined; ev(i, p, `Escalation resolved: ${text}`, 'action'); } } log(s, p, resolve ? 'Resolved escalation' : 'Responded to escalation', id); });
}
export function addCoordination(p: Persona, text: string, dept?: DeptId) {
  mutate(s => { s.coordination.unshift({ id: 'CO-' + s.seq++, by: p.name, text, at: today(), status: 'open', dept }); if (dept) note(s, { role: 'nodal', dept, title: 'Coordination request', body: text, type: 'assign', link: '/escalations' }); note(s, { role: 'cdpo', title: 'Coordination request raised', body: text, type: 'review' }); log(s, p, 'Raised coordination request', dept ?? 'general'); });
}
export function closeCoordination(p: Persona, id: string) { mutate(s => { const c = s.coordination.find(x => x.id === id)!; c.status = 'closed'; log(s, p, 'Closed coordination request', id); }); }
export function requestReport(p: Persona, name: string) { mutate(s => { s.reportRequests.unshift({ id: 'RPT-' + s.seq++, by: p.name, role: p.role, name, at: nowIso(), status: 'queued' }); log(s, p, 'Requested report', name); }); }
export function markReportReady(id: string) { mutate(s => { const r = s.reportRequests.find(x => x.id === id); if (r) r.status = 'ready'; }); }

// ---------- tasks, visits, measurements ----------
export function completeTask(p: Persona, id: string) { mutate(s => { const t = s.tasks.find(x => x.id === id)!; t.status = t.status === 'done' ? 'open' : 'done'; log(s, p, 'Updated task', t.title); }); }
export function addTask(p: Persona, t: Omit<Task, 'id' | 'status' | 'by'>) {
  mutate(s => { newTask(s, { ...t, by: p.name }); note(s, { role: t.toRole, title: 'New task assigned', body: t.title, type: 'assign', link: '/tasks' }); log(s, p, 'Assigned task', t.title); });
}
export function recordMeasurement(p: Persona, childId: string, m: { date: string; heightCm: number; weightKg: number; muacCm?: number }) {
  mutate(s => {
    const c = s.children.find(x => x.id === childId)!;
    c.measurements.push({ ...m, source: 'local', by: p.name }); c.measurements.sort((a, b) => a.date.localeCompare(b.date)); c.lastUpdated = m.date;
    const ratio = m.weightKg / expectedWeight(Math.max(1, ageMonths(c.dob)));
    if (ratio >= 0.86 && c.flag) c.flag = undefined; else if (ratio < 0.86) c.flag = { reason: 'Latest weight is lower than expected for age (screening only — not a diagnosis)', since: today() };
    s.tasks.filter(t => t.kind === 'measure' && t.childId === childId && t.status === 'open').forEach(t => (t.status = 'done'));
    if (c.flag) note(s, { role: 'ls', title: 'Child needs follow-up', body: `${c.name}: measurement recorded; still below expected range.`, type: 'review', link: '/children/' + childId });
    log(s, p, 'Recorded measurement', childId);
  });
}
export function requestRemeasure(p: Persona, childId: string, text: string) {
  mutate(s => { const c = s.children.find(x => x.id === childId)!; newTask(s, { title: `Re-measure ${c.name}${text ? ' — ' + text : ''}`, toRole: 'aww', childId, householdId: c.householdId, due: addDays(today(), 3), by: p.name, kind: 'measure' }); note(s, { role: 'aww', title: 'Remeasurement requested', body: `${c.name}: ${text || 'please re-measure'}`, type: 'assign', link: '/tasks' }); log(s, p, 'Requested remeasurement', childId); });
}
export function lsFieldCheck(p: Persona, childId: string, weight: number, height: number, text: string) {
  mutate(s => {
    const c = s.children.find(x => x.id === childId)!; const last = c.measurements[c.measurements.length - 1];
    const diff = last ? Math.abs(last.weightKg - weight) : 0; const disc = diff > 0.5;
    s.visits.push({ id: 'VIS-' + (400 + s.seq++), householdId: c.householdId, date: today(), status: 'submitted', by: p.name, byRole: p.role, interventionIds: [], purpose: 'Supervisor independent field check', observations: `Independent: ${weight} kg, ${height} cm. Recorded by AWW: ${last?.weightKg} kg. ${text}`, followUp: disc ? 'Discrepancy — remeasurement requested' : 'No discrepancy', findings: {} });
    if (disc) { newTask(s, { title: `Re-measure ${c.name} (supervisor found ${diff.toFixed(1)} kg difference)`, toRole: 'aww', childId, householdId: c.householdId, due: addDays(today(), 2), by: p.name, kind: 'measure' }); note(s, { role: 'aww', title: 'Measurement discrepancy', body: `${c.name}: please re-measure.`, type: 'returned', link: '/tasks' }); }
    log(s, p, 'Recorded independent field check', childId);
  });
}
export function saveVisit(p: Persona, v: Visit, submit: boolean) {
  mutate(s => {
    const vv: Visit = { ...v, status: submit ? 'submitted' : v.status === 'planned' && !submit ? 'planned' : 'draft', by: p.name, byRole: p.role };
    if (!v.id) vv.id = 'VIS-' + (500 + s.seq++);
    const k = s.visits.findIndex(x => x.id === vv.id); if (k >= 0) s.visits[k] = vv; else s.visits.unshift(vv);
    if (submit) {
      vv.interventionIds.forEach(id => { const i = s.interventions.find(x => x.id === id); if (i && vv.findings[id]) ev(i, p, `Field visit ${vv.id}: ${vv.findings[id]}`, 'action', undefined, vv.id); });
      if (vv.followUp) newTask(s, { title: `Follow-up from visit: ${vv.followUp.slice(0, 70)}`, toRole: p.role === 'aww' ? 'aww' : 'ls', householdId: vv.householdId, due: addDays(today(), 7), by: p.name, kind: 'follow' });
      note(s, { role: 'ls', title: 'Visit record submitted', body: `${vv.id} covering ${vv.interventionIds.length} case(s).`, type: 'review', link: '/visits' });
    }
    log(s, p, submit ? 'Submitted visit' : 'Saved visit draft', vv.id);
  });
}
export function submitCorrection(p: Persona, childId: string, field: string, oldValue: string, newValue: string, reason: string) {
  mutate(s => { s.corrections.unshift({ id: 'COR-' + s.seq++, childId, field, oldValue, newValue, reason, status: 'pending', by: p.name, at: today() }); note(s, { role: 'dswo', title: 'Data correction submitted', body: `${field} for ${childId}`, type: 'review', link: '/quality' }); log(s, p, 'Submitted data correction', childId); });
}
export function resolveCorrection(p: Persona, id: string, ok: boolean) {
  mutate(s => { const c = s.corrections.find(x => x.id === id)!; c.status = ok ? 'accepted' : 'rejected'; if (ok && c.field === 'Date of birth') { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(c.newValue); const ch = s.children.find(x => x.id === c.childId); if (m && ch) ch.dob = `${m[3]}-${m[2]}-${m[1]}`; } log(s, p, ok ? 'Accepted correction' : 'Rejected correction', id); });
}
export function guardianRequest(p: Persona, kind: string, text: string) {
  mutate(s => {
    const hh = hhOf(s, p.householdId!);
    newTask(s, { title: `${kind}: ${hh.guardianName} household — ${text.slice(0, 60)}`, toRole: 'aww', householdId: hh.id, due: addDays(today(), 3), by: p.name, kind: 'follow' });
    note(s, { role: 'aww', title: `New ${kind.toLowerCase()} from family`, body: text, type: 'assign', link: '/tasks' });
    if (kind === 'Complaint') note(s, { role: 'ls', title: 'Complaint from a family', body: 'A complaint was raised by a guardian. See Field Checks.', type: 'escalation', link: '/reviews' });
    log(s, p, `Guardian ${kind.toLowerCase()}`, hh.id);
  });
}
// ---------- imports / admin / notifications ----------
export function addImport(p: Persona, b: ImportBatch, issues: { type: 'duplicate' | 'missing_id' | 'conflict'; record: string; detail: string }[]) {
  mutate(s => { s.imports.unshift(b); issues.forEach(x => s.issues.unshift({ id: 'ISS-' + s.seq++, batch: b.id, ...x, status: 'open' })); note(s, { role: 'dswo', title: 'Import completed (simulated)', body: `${b.id}: ${b.imported} imported, ${issues.length} need manual review.`, type: 'review', link: '/imports' }); log(s, p, 'Ran simulated import', b.id); });
}
export function resolveIssue(p: Persona, id: string, resolution: string) { mutate(s => { const x = s.issues.find(i => i.id === id)!; x.status = 'resolved'; x.resolution = resolution; log(s, p, 'Resolved import issue', id); }); }
export function markRead(pid: string, ids: string[]) { mutate(s => { s.notices.filter(n => ids.includes(n.id) && !n.readBy.includes(pid)).forEach(n => n.readBy.push(pid)); }); }
export function toggleAccount(p: Persona, id: string) { mutate(s => { const a = s.accounts.find(x => x.id === id)!; a.active = !a.active; log(s, p, a.active ? 'Activated account' : 'Deactivated account', a.name); }); }
export function setAccountRole(p: Persona, id: string, role: RoleId) { mutate(s => { const a = s.accounts.find(x => x.id === id)!; a.role = role; log(s, p, 'Changed role assignment', `${a.name} → ${role}`); }); }
export function updateConfig(p: Persona, c: AppState['config']) { mutate(s => { s.config = c; log(s, p, 'Updated configuration', 'Pilot timeline parameters'); }); }

export const officerPool = officersOf;
export type { Child };
export { daysBetween };
export function setMilestone(p: Persona, childId: string, domain: string, level: 'independent' | 'assisted' | 'not_assessed') {
  mutate(s => { const c = s.children.find(x => x.id === childId)!; const m = c.milestones.find(x => x.domain === domain)!; m.level = level; c.lastUpdated = today(); log(s, p, 'Updated milestone observation', `${childId}/${domain}`); });
}
export function logAccess(p: Persona, target: string, reason: string) { mutate(s => { log(s, p, `Drill-down access (${reason})`, target); }); }
