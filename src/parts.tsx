import { useNavigate, Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { Child, Household, Intervention, Persona } from './types';
import { Badge, DataTable, FlagBadge, PriorityBadge, StageBadge } from './ui';
import type { Col } from './ui';
import { personas, deptShort } from './data/ref';
import { daysBetween, fmtDate, today, ageText } from './util';
import { isClosed, isOverdue } from './store';
import { canExport } from './access';

export const officerName = (id?: string) => (id ? personas.find(p => p.id === id)?.name ?? '—' : 'Not yet assigned');
export function DueBadge({ i }: { i: Intervention }) {
  if (isClosed(i)) return <span className="muted small">{i.stage >= 13 ? 'Closed' : 'Closed (not eligible)'}</span>;
  const d = daysBetween(today(), i.dueAt);
  if (d < 0) return <Badge tone="crit" icon={<span aria-hidden="true">!</span>}>{-d}d overdue · {fmtDate(i.dueAt)}</Badge>;
  if (d <= 3) return <Badge tone="warn">{d === 0 ? 'Due today' : `Due in ${d}d`} · {fmtDate(i.dueAt)}</Badge>;
  return <span className="small">{fmtDate(i.dueAt)}</span>;
}
export function IntTable({ items, p, hhLabel, pageSize = 8, exportName = 'interventions', extra, filters, selectable, bulk }: { items: Intervention[]; p: Persona; hhLabel?: (id: string) => string; pageSize?: number; exportName?: string; extra?: Col<Intervention>[]; filters?: ReactNode; selectable?: boolean; bulk?: (r: Intervention[]) => ReactNode }) {
  const go = useNavigate();
  const cols: Col<Intervention>[] = [
    { key: 'id', header: 'Case', sort: i => i.id, exp: i => i.id, render: i => <div><b className="small">{i.id}</b><br /><span className="xs muted">{i.title}</span></div> },
    ...(hhLabel ? [{ key: 'hh', header: 'Household', sort: (i: Intervention) => hhLabel(i.householdId), exp: (i: Intervention) => hhLabel(i.householdId), render: (i: Intervention) => <span className="small">{hhLabel(i.householdId)}</span> }] : []),
    { key: 'sector', header: 'Sector', sort: i => i.sector, exp: i => i.sector, render: i => <span className="small">{i.sector}</span> },
    { key: 'status', header: 'Status', sort: i => i.stage, exp: i => `${i.stage}/13`, render: i => <div className="col gap-s" style={{ alignItems: 'flex-start' }}><StageBadge i={i} /><FlagBadge f={i.flag} /></div> },
    { key: 'pri', header: 'Priority', sort: i => ['urgent', 'high', 'medium', 'low'].indexOf(i.priority), exp: i => i.priority, render: i => <PriorityBadge p={i.priority} urgent={i.urgent} /> },
    { key: 'due', header: 'Deadline', sort: i => i.dueAt, exp: i => i.dueAt, render: i => <DueBadge i={i} /> },
    { key: 'who', header: 'Assigned', sort: i => officerName(i.assignedOfficerId), exp: i => officerName(i.assignedOfficerId), render: i => <span className="small">{officerName(i.assignedOfficerId)}<br /><span className="xs muted">{deptShort[i.dept]}</span></span> },
    ...(extra ?? []),
  ];
  return <DataTable rows={items} cols={cols} rowKey={i => i.id} onRow={i => go('/interventions/' + i.id)} pageSize={pageSize} exportName={exportName} canExport={canExport(p)} selectable={selectable} bulk={bulk} filters={filters}
    search={i => `${i.id} ${i.title} ${i.beneficiary} ${i.sector} ${hhLabel?.(i.householdId) ?? ''}`} mobileTitle={i => <span>{i.title}<br /><span className="xs muted">{i.id}</span></span>} emptyTitle="No cases match" emptyText="Cases appear here once an assessment is approved and routed. Try clearing filters." />;
}
export function ChildLine({ c }: { c: Child }) { return <Link to={'/children/' + c.id}><b>{c.name}</b></Link>; }
export const childAge = (c: Child) => ageText(c.dob);
export const lastMeasure = (c: Child) => c.measurements[c.measurements.length - 1];
export const hhTitle = (h: Household) => `${h.guardianName} household`;
export { isOverdue };
