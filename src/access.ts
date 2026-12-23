import { useMemo } from 'react';
import type { AppState, Child, Household, Intervention, Persona, Task, Assessment, Visit, Inspection } from './types';
import { centres, sectors, blocks } from './data/ref';
import { useApp, usePersona, useUi } from './store';

/** Demonstration of intended access control. Real enforcement belongs in the backend. */
export function baseCentres(p: Persona): string[] {
  if (p.role === 'aww') return [p.centreId!];
  if (p.role === 'ls') return centres.filter(c => c.sectorId === p.sectorId).map(c => c.id);
  if (p.role === 'cdpo') return centres.filter(c => c.blockId === p.blockId).map(c => c.id);
  return centres.map(c => c.id);
}
export function scopeOptions(p: Persona): { id: string; label: string }[] {
  if (p.role === 'dswo' || p.role === 'collector') return [{ id: 'all', label: 'Whole district' }, ...blocks.map(b => ({ id: b.id, label: b.name + ' block' }))];
  if (p.role === 'cdpo') return [{ id: 'all', label: 'Whole project' }, ...sectors.filter(s => s.blockId === p.blockId).map(s => ({ id: s.id, label: s.name }))];
  if (p.role === 'ls') return [{ id: 'all', label: 'All my centres' }, ...baseCentres(p).map(id => ({ id, label: centres.find(c => c.id === id)!.name }))];
  return [];
}
export function centresFor(p: Persona, sel: string): string[] {
  const base = baseCentres(p);
  if (sel === 'all') return base;
  const ids = centres.filter(c => c.id === sel || c.sectorId === sel || c.blockId === sel).map(c => c.id);
  return base.filter(id => ids.includes(id));
}
export interface Scoped {
  centreIds: string[]; households: Household[]; children: Child[]; interventions: Intervention[]; assessments: Assessment[]; tasks: Task[]; visits: Visit[]; inspections: Inspection[];
}
export function scopeData(s: AppState, p: Persona, sel: string): Scoped {
  const cids = centresFor(p, sel);
  const hhCentre = (id: string) => s.households.find(h => h.id === id)?.centreId ?? '';
  let ints: Intervention[];
  switch (p.role) {
    case 'nodal': ints = s.interventions.filter(i => i.dept === p.dept && i.stage >= 5); break;
    case 'officer': ints = s.interventions.filter(i => i.assignedOfficerId === p.id); break;
    case 'auditor': { const ids = s.inspections.filter(x => x.auditorId === p.id).map(x => x.interventionId); ints = s.interventions.filter(i => ids.includes(i.id)); break; }
    case 'guardian': ints = s.interventions.filter(i => i.householdId === p.householdId); break;
    case 'admin': ints = []; break;
    default: ints = s.interventions.filter(i => cids.includes(hhCentre(i.householdId)));
  }
  const hhIds = new Set(ints.map(i => i.householdId));
  let households: Household[];
  if (p.role === 'guardian') households = s.households.filter(h => h.id === p.householdId);
  else if (['nodal', 'officer', 'auditor'].includes(p.role)) households = s.households.filter(h => hhIds.has(h.id));
  else if (p.role === 'admin') households = [];
  else households = s.households.filter(h => cids.includes(h.centreId));
  const hset = new Set(households.map(h => h.id));
  const children = p.role === 'admin' || ['nodal', 'officer', 'auditor'].includes(p.role) ? [] : s.children.filter(c => hset.has(c.householdId));
  const assessments = s.assessments.filter(a => hset.has(a.householdId));
  const iset = new Set(ints.map(i => i.id));
  const tasks = s.tasks.filter(t => {
    if (t.toRole !== p.role) return false;
    if (t.toUser && t.toUser !== p.id) return false;
    if (p.role === 'aww') return hhCentre(t.householdId ?? '') === p.centreId;
    if (p.role === 'ls') return cids.includes(hhCentre(t.householdId ?? ''));
    if (p.role === 'officer' || p.role === 'nodal') return !t.interventionId || iset.has(t.interventionId);
    return true;
  });
  const visits = s.visits.filter(v => (p.role === 'officer' || p.role === 'nodal' || p.role === 'auditor' ? v.interventionIds.some(id => iset.has(id)) : hset.has(v.householdId)));
  const inspections = s.inspections.filter(x => (p.role === 'auditor' ? x.auditorId === p.id : iset.has(x.interventionId)));
  return { centreIds: cids, households, children, interventions: ints, assessments, tasks, visits, inspections };
}
export function useScoped(): { p: Persona; s: AppState; d: Scoped } {
  const s = useApp(); const p = usePersona()!; const ui = useUi();
  const d = useMemo(() => scopeData(s, p, ui.scope), [s, p, ui.scope]);
  return { p, s, d };
}
export const canSeeClinical = (p: Persona, dept: string) => (p.role === 'officer' || p.role === 'nodal') ? p.dept === dept && dept === 'health' : p.role === 'aww' || p.role === 'ls' || p.role === 'cdpo';
export const canSeeInternal = (p: Persona) => !['guardian', 'collector', 'admin'].includes(p.role);
export const canSeePII = (p: Persona) => !['collector', 'admin'].includes(p.role);
export const canExport = (p: Persona) => ['ls', 'cdpo', 'dswo', 'collector', 'nodal', 'auditor'].includes(p.role);
export const hhName = (s: AppState, id: string) => s.households.find(h => h.id === id)?.guardianName ?? id;
export const hhLabel = (s: AppState, id: string) => { const h = s.households.find(x => x.id === id); return h ? `${h.headName.split(' ').slice(-1)[0]} household · ${id}` : id; };
export function noticesFor(s: AppState, p: Persona) {
  return s.notices.filter(n => n.role === p.role && (!n.userId || n.userId === p.id) && (!n.dept || n.dept === p.dept) && (!n.householdId || n.householdId === p.householdId)).sort((a, b) => b.at.localeCompare(a.at));
}
