import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, CalendarDays, CheckCircle2, ClipboardList, Home, Ruler, Search, Users } from 'lucide-react';
import { useScoped } from '../access';
import type { Scoped } from '../access';
import { Badge, Callout, Card, Donut, HBar, PAL, PageHead, PageSkeleton, Progress, Stacked, Stat, Trend, useLoading, InfoTip, Reveal, Empty, PriorityBadge } from '../ui';
import { blocks, centreName, centres, deptName, deptList, deptShort, personas, roleMeta, schemes } from '../data/ref';
import { completeTask, isClosed, isOverdue, markReportReady } from '../store';
import { daysBetween, fmtDate, groupCount, pct, today, addDays } from '../util';
import { DueBadge, IntTable, lastMeasure, officerName } from '../parts';
import type { AppState, Intervention } from '../types';
import { GuardianHome } from './guardian';
import { AdminHome } from './admin';

const measured = (c: { measurements: { date: string }[] }) => c.measurements.length > 0 && daysBetween(c.measurements[c.measurements.length - 1].date, today()) <= 30;
const GREEN = PAL.green, AMBER = PAL.amber, RED = PAL.red, BLUE = PAL.blue, TEAL = PAL.teal;
const stageGroup = (i: Intervention) => (isClosed(i) ? 'Completed' : i.stage <= 4 ? 'Awaiting approval' : i.stage <= 8 ? 'With department' : 'Delivery & verification');
const statusDonut = (ints: Intervention[]) => { const c = groupCount(ints, stageGroup); return [{ name: 'Awaiting approval', value: c['Awaiting approval'] ?? 0, color: AMBER }, { name: 'With department', value: c['With department'] ?? 0, color: BLUE }, { name: 'Delivery & verification', value: c['Delivery & verification'] ?? 0, color: TEAL }, { name: 'Completed', value: c['Completed'] ?? 0, color: GREEN }]; };
const pendOngoingDone = (ints: Intervention[]) => ({ Pending: ints.filter(i => !isClosed(i) && i.stage <= 5).length, Ongoing: ints.filter(i => !isClosed(i) && i.stage > 5).length, Completed: ints.filter(isClosed).length });

export default function Dashboard() {
  const { p } = useScoped(); const loading = useLoading(300);
  if (loading) return <PageSkeleton />;
  switch (p.role) {
    case 'aww': return <AwwHome />; case 'ls': return <LsHome />; case 'cdpo': return <CdpoHome />; case 'dswo': return <DswoHome />; case 'collector': return <CollectorHome />;
    case 'nodal': case 'officer': return <DeptHome />; case 'auditor': return <AuditorHome />; case 'guardian': return <GuardianHome />; case 'admin': return <AdminHome />;
  }
}
const Greeting = ({ sub }: { sub: string }) => { const { p } = useScoped(); return <PageHead title={`Hello, ${p.name.split(' ')[0]}`} sub={sub} />; };
const Note = ({ children }: { children: string }) => <p className="xs muted mt-s">{children}</p>;

// ---------------- AWW ----------------
function AwwHome() {
  const { p, s, d } = useScoped(); const go = useNavigate();
  const due = d.children.filter(c => !measured(c)); const prio = d.children.filter(c => c.flag); const tasks = d.tasks.filter(t => t.status === 'open').sort((a, b) => a.due.localeCompare(b.due));
  const visitsPending = d.visits.filter(v => v.status === 'planned'); const docTasks = tasks.filter(t => t.kind === 'docs' || t.kind === 'follow');
  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; const att = months.map((m, k) => ({ name: m, 'Average attendance': Math.round(d.children.reduce((a, c) => a + c.attendance[k].pct, 0) / Math.max(1, d.children.length)) }));
  const thr = pct(d.children.filter(c => c.thrDays >= 21).length, d.children.length), hcm = pct(d.children.filter(c => c.hcmDays >= 18).length, d.children.length), mcov = pct(d.children.filter(measured).length, d.children.length);
  const todays = tasks.filter(t => t.due <= addDays(today(), 2));
  const needAssess = d.households.filter(h => !h.assessmentId || ['draft', 'returned'].includes(s.assessments.find(a => a.id === h.assessmentId)?.status ?? ''));
  return (<>
    <Greeting sub={`${centreName(p.centreId!)} · ${fmtDate(today())}. Your most urgent work is first.`} />
    {tasks.length > 0 && <Card className="mb warn" title={<><ClipboardList size={18} /> Today’s tasks</>} right={<Link className="small" to="/tasks">All tasks ({tasks.length})</Link>}>
      <ul className="col" style={{ listStyle: 'none', padding: 0, margin: 0 }}>{(todays.length ? todays : tasks).slice(0, 5).map(t => <li key={t.id} className="row between wrap" style={{ gap: '.5rem' }}><label className="row" style={{ flex: 1, minWidth: 0 }}><input type="checkbox" checked={false} onChange={() => completeTask(p, t.id)} aria-label={`Mark done: ${t.title}`} /><span className="small">{t.title}</span></label><Badge tone={t.due < today() ? 'crit' : t.due === today() ? 'warn' : 'neutral'}>{t.due < today() ? 'Overdue' : t.due === today() ? 'Today' : fmtDate(t.due)}</Badge></li>)}</ul></Card>}
    <div className="grid g4 mb card" data-tour="stats">
      <Stat n={d.children.length} label="Enrolled children" icon={<Users size={14} />} onClick={() => go('/children')} sub={centreName(p.centreId!)} />
      <Stat n={due.length} label="Due for measurement" tone={due.length ? 'warn' : 'ok'} onClick={() => go('/children?due=1')} sub="No measurement in 30 days" tip="Children whose latest height/weight is more than 30 days old." />
      <Stat n={prio.length} label="Priority follow-ups" tone={prio.length ? 'crit' : 'ok'} onClick={() => go('/children?flag=1')} sub="Flagged by screening" tip="Flags come from simple rules (weight, missed measurement, attendance). They are not diagnoses." />
      <Stat n={visitsPending.length} label="Pending home visits" onClick={() => go('/visits')} sub="Planned, not yet recorded" />
      <Stat n={docTasks.length} label="Document / eligibility tasks" onClick={() => go('/tasks')} sub="Waiting on you" />
      <Stat n={needAssess.length} label="Households to assess" onClick={() => go('/households')} sub="Not started, draft or returned" />
      <Stat n={`${mcov}%`} label="Measured in last 30 days" tone={mcov < 70 ? 'warn' : 'ok'} sub="of enrolled children" />
      <Stat n={d.interventions.filter(i => !isClosed(i)).length} label="Open cases for my families" onClick={() => go('/interventions')} sub="Across all departments" />
    </div>
    <h2 className="mb">Quick actions</h2>
    <div className="grid g4 mb" data-tour="quick">
      <Link className="big-action" to="/children?due=1"><Ruler size={26} />Record measurement</Link><Link className="big-action" to="/households"><Home size={26} />Start assessment</Link>
      <Link className="big-action" to="/visits/new"><CalendarDays size={26} />Plan / record visit</Link><Link className="big-action" to="/schemes"><Search size={26} />Scheme guide</Link></div>
    {needAssess.length > 0 && <Card title="Households needing assessment" className="mb">{needAssess.slice(0, 4).map(h => { const as = s.assessments.find(a => a.id === h.assessmentId); return <div key={h.id} className="row between wrap" style={{ padding: '.5rem 0', borderBottom: '1px solid var(--border)' }}><div><b className="small">{h.guardianName}</b> <span className="xs muted">{h.id}</span><br />{as?.status === 'returned' ? <Badge tone="crit">Returned: {as.notes[as.notes.length - 1]?.text.slice(0, 50)}…</Badge> : as?.status === 'draft' ? <Badge tone="warn">Draft saved</Badge> : <Badge tone="neutral">Not started</Badge>}</div><Link className="btn sm primary" to={`/households/${h.id}/assess`}>{as ? 'Continue' : 'Start'}</Link></div>; })}</Card>}
    <div className="grid g2">
      <Reveal><Trend title="Attendance trend" sub="Average attendance of enrolled children, last 6 months" data={att} lines={[{ key: 'Average attendance', color: TEAL }]} unit="%" yLabel="% days present" tip="Attendance availability from the import is unconfirmed; locally recorded registers are used here." source="Anganwadi register (mock)" /></Reveal>
      <Reveal><Card title="Nutrition & service coverage" tip={<InfoTip title="How is this counted?" source="Mock import + local records">Share of enrolled children who received take-home ration on ≥21 days, hot meals on ≥18 days, or were measured within 30 days.</InfoTip>}>
        {([['Take-home ration (≥21 days)', thr], ['Hot cooked meals (≥18 days)', hcm], ['Measured in last 30 days', mcov]] as [string, number][]).map(([l, v]) => <div key={l} className="mb"><div className="row between small"><span>{l}</span><b>{v}%</b></div><Progress v={v} tone={v < 60 ? 'warn' : undefined} label={l} /></div>)}<Note>Denominator: all enrolled children in this centre.</Note></Card></Reveal>
    </div>
    <Reveal><Card title="Upcoming schedule" className="mt" tip={<InfoTip title="Calendar">Shows task deadlines and planned visits for the next 7 days.</InfoTip>}><MiniCal tasks={tasks.map(t => t.due)} visits={d.visits.filter(v => v.status === 'planned').map(v => v.date)} /></Card></Reveal>
  </>);
}
function MiniCal({ tasks, visits }: { tasks: string[]; visits: string[] }) {
  const days = Array.from({ length: 7 }, (_, k) => addDays(today(), k));
  return <div className="cal" role="list" aria-label="Next 7 days">{days.map(dd => { const t = tasks.filter(x => x === dd).length, v = visits.filter(x => x === dd).length; return <div role="listitem" key={dd} className={`d ${dd === today() ? 't' : ''} ${t || v ? 'has' : ''}`}><b>{new Date(dd).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' })}</b><br />{new Date(dd).getUTCDate()}<br /><span className="xs">{t ? `${t} task${t > 1 ? 's' : ''}` : ''}{v ? ` ${v} visit` : ''}{!t && !v ? '—' : ''}</span></div>; })}</div>;
}

// ---------------- LS ----------------
function LsHome() {
  const { p, s, d } = useScoped(); const go = useNavigate();
  const queue = d.assessments.filter(a => a.status === 'submitted'); const returns = d.assessments.filter(a => a.status === 'returned');
  const overdue = d.interventions.filter(isOverdue); const rechecks = d.tasks.filter(t => t.kind === 'measure' && t.status === 'open');
  const perCentre = d.centreIds.map(id => { const kids = d.children.filter(c => c.centreId === id); return { name: centreName(id).replace('AWC ', ''), value: pct(kids.filter(measured).length, kids.length) }; });
  const stk = d.centreIds.map(id => { const ints = d.interventions.filter(i => s.households.find(h => h.id === i.householdId)?.centreId === id); const c = pendOngoingDone(ints); return { name: centreName(id).replace('AWC ', ''), ...c }; });
  const prio = d.children.filter(c => c.flag).slice(0, 5);
  return (<><PageHead title="Sector overview" sub={`${p.scope} · ${d.centreIds.length} Anganwadi Centres · reviews first, then performance.`} />
    <Card className={`mb ${queue.length ? 'warn' : 'ok'}`} title="Assessments awaiting your review" right={<Link to="/reviews" className="btn sm primary" data-tour="primary">Open reviews ({queue.length})</Link>}>
      {queue.length ? queue.slice(0, 4).map(a => { const h = s.households.find(x => x.id === a.householdId)!; return <div key={a.id} className="row between wrap" style={{ padding: '.45rem 0', borderBottom: '1px solid var(--border)' }}><span className="small"><b>{h.guardianName} household</b> · {centreName(h.centreId)} · {a.gaps.length} possible gap(s)</span><Link to="/reviews" className="btn sm">Review</Link></div>; }) : <p className="muted small"><CheckCircle2 size={14} /> Nothing waiting. New AWW submissions appear here immediately.</p>}</Card>
    <div className="card grid g4 mb">
      <Stat n={d.centreIds.length} label="Centres supervised" onClick={() => go('/centres')} /><Stat n={queue.length} label="Awaiting review" tone={queue.length ? 'warn' : 'ok'} onClick={() => go('/reviews')} sub={`${returns.length} returned to AWWs`} />
      <Stat n={rechecks.length} label="Pending rechecks" onClick={() => go('/fieldchecks')} sub="Remeasurement tasks open" /><Stat n={overdue.length} label="Overdue follow-ups" tone={overdue.length ? 'crit' : 'ok'} onClick={() => go('/interventions?status=overdue')} sub="Cases past deadline" /></div>
    <div className="grid g2"><HBar title="Measurement coverage by centre" sub="% of enrolled children measured in the last 30 days" data={perCentre} unit="%" max={100} color={TEAL} tip="Numerator: children with a measurement ≤30 days old. Denominator: enrolled children in the centre." source="Imported + local measurements (mock)" onBar={() => go('/children?due=1')} />
      <Stacked title="Case progress by centre" sub="Pending, ongoing and completed interventions" data={stk} keys={[{ key: 'Pending', color: AMBER }, { key: 'Ongoing', color: BLUE }, { key: 'Completed', color: GREEN }]} onBar={(_, k) => go(k === 'Completed' ? '/interventions?status=closed' : '/interventions?status=open')} tip="Pending = before department assignment completes. Ongoing = with a department. Completed = verified closure." source="Case register (mock)" /></div>
    <Card title="Priority children" className="mt" right={<Link to="/priority" className="small">See all</Link>}>{prio.map(c => <div key={c.id} className="row between" style={{ padding: '.45rem 0', borderBottom: '1px solid var(--border)' }}><div><Link to={'/children/' + c.id}><b>{c.name}</b></Link> <span className="xs muted">{centreName(c.centreId)}</span><br /><span className="small muted">{c.flag!.reason}</span></div><Badge tone="warn" icon={<AlertTriangle size={12} />}>Follow-up</Badge></div>)}{!prio.length && <Empty title="No flagged children" />}</Card>
    <Overdue ints={overdue} /></>);
}
function Overdue({ ints }: { ints: Intervention[] }) { const { p } = useScoped(); if (!ints.length) return null; return <Card title="Overdue and escalated cases" className="mt crit"><IntTable items={ints} p={p} pageSize={5} /></Card>; }

// ---------------- CDPO ----------------
function CdpoHome() {
  const { p, s, d } = useScoped(); const go = useNavigate();
  const queue = d.assessments.filter(a => a.status === 'forwarded'); const pend = d.interventions.filter(i => i.stage === 4); const esc = s.escalations.filter(e => e.status === 'open');
  const assessed = d.households.filter(h => h.assessmentId).length; const open = d.interventions.filter(i => !isClosed(i)); const overdue = d.interventions.filter(isOverdue);
  const byDept = deptList.map(x => ({ name: deptShort[x], value: d.interventions.filter(i => i.dept === x && !isClosed(i)).length, color: [BLUE, AMBER, '#7C5CE6', TEAL, '#0E9AA7', RED][deptList.indexOf(x)] })).filter(x => x.value);
  const dd = deptList.map(x => { const ints = d.interventions.filter(i => i.dept === x && i.stage >= 5); return { name: deptShort[x], Completed: ints.filter(isClosed).length, Overdue: ints.filter(isOverdue).length, Ongoing: ints.filter(i => !isClosed(i) && !isOverdue(i)).length }; });
  const cov = d.centreIds.map(id => { const hs = d.households.filter(h => h.centreId === id); return { name: centreName(id).replace('AWC ', ''), value: pct(hs.filter(h => h.assessmentId).length, hs.length) }; });
  return (<><PageHead title="Project dashboard" sub={`${p.scope} · approvals and escalations first.`} />
    <Card className={`mb ${queue.length ? 'warn' : 'ok'}`} title="Referral approvals pending" right={<Link to="/approvals" className="btn sm primary" data-tour="primary">Open approvals ({queue.length})</Link>}>{queue.length ? queue.slice(0, 4).map(a => { const h = s.households.find(x => x.id === a.householdId)!; return <div key={a.id} className="row between wrap" style={{ padding: '.45rem 0', borderBottom: '1px solid var(--border)' }}><span className="small"><b>{h.guardianName} household</b> · {a.gaps.length} case(s) · reviewed by Lady Supervisor</span><Link to="/approvals" className="btn sm">Approve</Link></div>; }) : <p className="muted small">No pending approvals.</p>}</Card>
    <div className="card grid g4 mb"><Stat n={`${pct(assessed, d.households.length)}%`} label="Households assessed" sub={`${assessed} of ${d.households.length} households`} tip="Denominator: all households linked to enrolled children in the project." /><Stat n={pend.length} label="Pending referral approvals" tone={pend.length ? 'warn' : 'ok'} onClick={() => go('/approvals')} /><Stat n={open.length} label="Open cases" onClick={() => go('/interventions?status=open')} sub={`${overdue.length} overdue`} /><Stat n={esc.length} label="Escalation queue" tone={esc.length ? 'crit' : 'ok'} onClick={() => go('/coordination')} /></div>
    <div className="grid g2"><Donut title="Open cases by department" data={byDept} onSlice={n => go('/interventions?dept=' + deptList.find(x => deptShort[x] === n))} tip="Click a segment to open the filtered list." source="Case register (mock)" />
      <Stacked title="Completed vs overdue by department" data={dd} horizontal keys={[{ key: 'Completed', color: GREEN }, { key: 'Ongoing', color: BLUE }, { key: 'Overdue', color: RED }]} onBar={(n, k) => go('/interventions?dept=' + deptList.find(x => deptShort[x] === n) + (k === 'Overdue' ? '&status=overdue' : ''))} source="Cases routed to departments" /></div>
    <div className="mt"><HBar title="Welfare coverage by centre" sub="% of households with a completed assessment" data={cov} unit="%" max={100} tip="Coverage of assessment, not of benefits. Eligible beneficiaries are counted only after official verification." source="Household register (mock)" /></div>
    <Card title="Escalation queue" className="mt">{esc.length ? esc.map(e => <div key={e.id} className="row between wrap" style={{ padding: '.45rem 0', borderBottom: '1px solid var(--border)' }}><span className="small"><Badge tone={e.severity === 'high' ? 'crit' : 'warn'}>{e.severity}</Badge> <b>{e.title}</b><br /><span className="xs muted">{e.raisedBy} · {fmtDate(e.at)}</span></span>{e.interventionId ? <Link className="btn sm" to={'/interventions/' + e.interventionId}>Open case</Link> : <Link className="btn sm" to="/coordination">Open</Link>}</div>) : <p className="muted small">No open escalations.</p>}</Card></>);
}

// ---------------- DSWO ----------------
function DswoHome() {
  const { s, d } = useScoped(); const go = useNavigate(); const rows = s.imports.reduce((a, b) => a + b.rows, 0), imp = s.imports.reduce((a, b) => a + b.imported, 0); const issues = s.issues.filter(x => x.status === 'open');
  const assessed = d.households.filter(h => h.assessmentId).length; const ints = d.interventions; const closed = ints.filter(isClosed).length; const verifiedElig = new Set(ints.filter(i => ['verified_eligible', 'approved', 'received'].includes(i.eligibility.status)).map(i => i.householdId)).size; const unknown = new Set(ints.filter(i => ['unknown', 'missing_info', 'potential'].includes(i.eligibility.status)).map(i => i.householdId)).size;
  const blk = blocks.map(b => { const ids = centres.filter(c => c.blockId === b.id).map(c => c.id); const hs = d.households.filter(h => ids.includes(h.centreId)); return { name: b.name, value: pct(hs.filter(h => h.assessmentId).length, hs.length) }; });
  const delivered = ints.filter(i => i.stage >= 11).length;
  return (<><PageHead title="District overview" sub="Sundargarh pilot · programme statistics, data quality and coverage gaps." />
    <div className="card grid g4 mb"><Stat n={d.children.length} label="Enrolled children (imported)" onClick={() => go('/children')} sub={`${d.children.filter(c => c.flag).length} need follow-up`} /><Stat n={`${pct(imp, rows)}%`} label="Import completeness" sub={`${imp} of ${rows} rows imported`} tip="Share of rows in all mock import files that were accepted. Rest are duplicates, missing IDs or conflicts." onClick={() => go('/imports')} /><Stat n={issues.length} label="Data issues to review" tone={issues.length ? 'warn' : 'ok'} onClick={() => go('/quality')} /><Stat n={`${pct(closed, ints.length)}%`} label="Closure rate" sub={`${closed} of ${ints.length} cases verified closed`} /></div>
    <Callout tone="warn"><b>Integration status:</b> imports are <b>mock / simulated</b>. “Integration approval required” — no live Poshan Tracker connection exists.</Callout>
    <div className="grid g2 mt"><Donut title="Intervention status" data={statusDonut(ints)} onSlice={() => go('/interventions')} source="Case register (mock)" tip="Every case is counted once, by where it is in the lifecycle." />
      <Card title="Scheme coverage gaps" tip={<InfoTip title="Correct denominators">Households with confirmed eligibility are counted separately from households whose eligibility is still unknown or unverified. Unknown ≠ ineligible.</InfoTip>}>
        <p className="small muted">Of <b>{assessed}</b> assessed households:</p>
        {([['Officially verified eligible for ≥1 scheme', verifiedElig, GREEN], ['Potential / unknown / missing info (not yet verified)', unknown, AMBER], ['Officially verified NOT eligible for ≥1 scheme', new Set(ints.filter(i => i.eligibility.status === 'verified_not_eligible').map(i => i.householdId)).size, PAL.grey]] as [string, number, string][]).map(([l, v, c]) => <div key={l} className="mb"><div className="row between small"><span>{l}</span><b>{v} ({pct(v, assessed)}%)</b></div><div className="prog"><i style={{ width: pct(v, assessed) + '%', background: c }} /></div></div>)}<Note>Households may appear in both first and second rows if they have several cases.</Note></Card></div>
    <div className="grid g2 mt"><HBar title="Block-wise assessment coverage" data={blk} unit="%" max={100} source="Household register (mock)" /><Card title="Verification & closure"><div className="grid g2"><Stat n={`${pct(delivered, ints.filter(i => i.stage >= 5).length)}%`} label="Reached delivery" sub="of cases routed to departments" /><Stat n={`${pct(ints.filter(i => i.stage >= 13).length, Math.max(1, delivered))}%`} label="Verified closure" sub="of delivered cases" tip="Closure needs independent receipt confirmation (and audit where sampled)." /></div><Note>Dates: all cases created in the last 90 days. Source: shared mock dataset.</Note></Card></div></>);
}

// ---------------- Collector ----------------
function CollectorHome() {
  const { s, d } = useScoped(); const go = useNavigate(); const ints = d.interventions;
  const dept = deptList.map(x => { const i2 = ints.filter(i => i.dept === x && i.stage >= 5); return { name: deptShort[x], value: pct(i2.filter(isClosed).length, i2.length) }; });
  const cov = blocks.map(b => { const ids = centres.filter(c => c.blockId === b.id).map(c => c.id); const hs = d.households.filter(h => ids.includes(h.centreId)); return { name: b.name, value: pct(hs.filter(h => h.assessmentId).length, hs.length) }; });
  const backlog = deptList.map(x => ({ name: deptShort[x], Pending: ints.filter(i => i.dept === x && !isClosed(i) && i.stage <= 6).length, Ongoing: ints.filter(i => i.dept === x && !isClosed(i) && i.stage > 6).length }));
  const ov = ints.filter(isOverdue); const sev = groupCount(ov, i => i.priority);
  const sevData = [['urgent', RED], ['high', AMBER], ['medium', BLUE], ['low', PAL.grey]].map(([k, c]) => ({ name: k[0].toUpperCase() + k.slice(1), value: sev[k] ?? 0, color: c }));
  const mon = ['Sep', 'Oct', 'Nov', 'Dec']; const closedBy = ints.filter(i => i.stage >= 13).map(i => Number(addDays(i.createdAt, 22).slice(5, 7))); const trend = [9, 10, 11, 12].map((m, k) => ({ name: mon[k], 'Independently verified deliveries': closedBy.filter(x => x === m).length }));
  const esc = s.escalations.filter(e => e.status === 'open');
  return (<><PageHead title="Executive overview" sub="District aggregates. Personal details of children and households are hidden by default." />
    <div className="card grid g4 mb"><Stat n={ints.length} label="Cases in pilot" sub="All departments" /><Stat n={`${pct(ints.filter(isClosed).length, ints.length)}%`} label="Verified closure" tip="Closed only after independent receipt confirmation." /><Stat n={ov.length} label="Overdue cases" tone={ov.length ? 'crit' : 'ok'} sub={`${sev.urgent ?? 0} urgent`} onClick={() => go('/escalations')} /><Stat n={esc.length} label="Open escalations" tone={esc.length ? 'warn' : 'ok'} onClick={() => go('/escalations')} /></div>
    <div className="grid g2"><HBar title="Department-wise delivery performance" sub="% of routed cases with verified closure" data={dept} unit="%" max={100} onBar={() => go('/departments')} source="Case register (mock)" tip="Numerator: verified-closed cases. Denominator: cases routed to the department." /><HBar title="Welfare assessment coverage by block" data={cov} unit="%" max={100} onBar={() => go('/geo')} source="Household register (mock)" /></div>
    <div className="grid g2 mt"><Stacked title="Intervention backlog by department" data={backlog} keys={[{ key: 'Pending', color: AMBER }, { key: 'Ongoing', color: BLUE }]} horizontal onBar={() => go('/departments')} source="Open cases" /><Donut title="Overdue cases by severity" data={sevData} onSlice={() => go('/escalations')} source="Priority at case level" /></div>
    <div className="mt"><Trend title="Independently verified benefit delivery" sub="Cases reaching verified closure, by month" data={trend} lines={[{ key: 'Independently verified deliveries', color: GREEN }]} source="Closure events (mock)" tip="Counts only cases closed after independent receipt confirmation." /></div>
    <Card title="Bottlenecks needing attention" className="mt" right={<Link to="/escalations" className="small">Escalations</Link>}>{esc.map(e => <div key={e.id} className="row between" style={{ padding: '.4rem 0', borderBottom: '1px solid var(--border)' }}><span className="small"><Badge tone={e.severity === 'high' ? 'crit' : 'warn'}>{e.severity}</Badge> {e.title}</span><span className="xs muted">{e.dept ? deptShort[e.dept] : ''}</span></div>)}{!esc.length && <p className="muted small">None.</p>}</Card></>);
}

// ---------------- Department (nodal & officer) ----------------
function DeptHome() {
  const { p, s, d } = useScoped(); const go = useNavigate(); const ints = d.interventions; const nodal = p.role === 'nodal';
  const incoming = ints.filter(i => i.stage === 5); const verify = ints.filter(i => i.stage === 6 || i.stage === 7 || i.documents.some(x => x.status === 'review') && !isClosed(i)); const docs = ints.reduce((a, i) => a + (isClosed(i) ? 0 : i.documents.filter(x => x.status === 'missing').length), 0);
  const deliv = ints.filter(i => i.stage === 10); const over = ints.filter(isOverdue); const decisions = ints.flatMap(i => i.timeline.filter(t => /decision|sanction|delivery|eligib/i.test(t.text)).map(t => ({ ...t, id: i.id }))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
  const visits = d.visits.filter(v => v.status === 'planned');
  const work = nodal ? personas.filter(x => x.role === 'officer' && x.dept === p.dept).map(o => ({ name: o.name, Open: ints.filter(i => i.assignedOfficerId === o.id && !isClosed(i)).length, Overdue: ints.filter(i => i.assignedOfficerId === o.id && isOverdue(i)).length })) : [];
  return (<><PageHead title={nodal ? `${deptName[p.dept!]} dashboard` : 'My work'} sub={nodal ? 'Only your department’s cases are shown. Unrelated departments’ details stay hidden.' : `${p.title} · cases assigned to you.`} />
    {nodal && incoming.length > 0 && <Card className="mb warn" title="Incoming referrals to allocate" right={<Link to="/referrals" className="btn sm primary" data-tour="primary">Allocate ({incoming.length})</Link>}>{incoming.slice(0, 3).map(i => <div key={i.id} className="row between small" style={{ padding: '.35rem 0' }}><span><b>{i.title}</b> · {i.id} {i.urgent && <Badge tone="crit">Urgent</Badge>}</span><DueBadge i={i} /></div>)}</Card>}
    <div className="card grid g4 mb"><Stat n={ints.filter(i => !isClosed(i)).length} label="Assigned cases" onClick={() => go('/interventions?status=open')} /><Stat n={verify.length} label="Need verification" tone={verify.length ? 'warn' : 'ok'} onClick={() => go(nodal ? '/interventions' : '/verification')} /><Stat n={docs} label="Documents missing" tone={docs ? 'warn' : 'ok'} sub="Waiting on families" /><Stat n={deliv.length} label="Awaiting delivery" onClick={() => go(nodal ? '/interventions' : '/delivery')} /><Stat n={over.length} label="Overdue cases" tone={over.length ? 'crit' : 'ok'} onClick={() => go('/interventions?status=overdue')} /><Stat n={visits.length} label="Upcoming visits" onClick={() => go('/visits')} /></div>
    {!nodal && <Card title="Priority work" className="mb" right={<Link to="/interventions" className="small">All cases</Link>}><IntTable items={[...ints].filter(i => !isClosed(i)).sort((a, b) => a.dueAt.localeCompare(b.dueAt)).slice(0, 5)} p={p} pageSize={5} /></Card>}
    <div className="grid g2">{nodal ? <Stacked title="Officer workload" data={work} keys={[{ key: 'Open', color: BLUE }, { key: 'Overdue', color: RED }]} horizontal source="Cases per designated officer" /> : <Donut title="My cases by stage" data={statusDonut(ints)} onSlice={() => go('/interventions')} />}
      <Card title="Recent decisions & activity">{decisions.map((t, k) => <div key={k} style={{ padding: '.4rem 0', borderBottom: '1px solid var(--border)' }}><span className="small">{t.text}</span><br /><span className="xs muted"><Link to={'/interventions/' + t.id}>{t.id}</Link> · {fmtDate(t.at)}</span></div>)}{!decisions.length && <p className="muted small">No decisions yet.</p>}</Card></div>
    <Overdue ints={over} /></>);
}

// ---------------- Auditor ----------------
function AuditorHome() {
  const { s, d } = useScoped(); const go = useNavigate(); const ins = d.inspections; const open = ins.filter(x => x.status !== 'completed'); const done = ins.filter(x => x.status === 'completed'); const disc = done.filter(x => x.discrepancies.length || (x.observed && !x.observed.matches));
  return (<><PageHead title="Audit dashboard" sub="Your assigned inspections and samples. Original records and earlier decisions are always preserved." />
    <div className="card grid g4 mb"><Stat n={open.length} label="Inspections to do" tone={open.length ? 'warn' : 'ok'} onClick={() => go('/inspections')} /><Stat n={ins.filter(x => x.status === 'reinspect').length} label="Re-inspections" tone="crit" sub="After receipt disputes" /><Stat n={done.length} label="Completed" /><Stat n={`${pct(disc.length, done.length)}%`} label="With discrepancy" tip="Share of completed inspections where observation differed from the department record." /></div>
    <div className="grid g2"><Donut title="Inspection outcomes" data={[{ name: 'To do', value: ins.filter(x => x.status === 'assigned').length, color: AMBER }, { name: 'Re-inspect', value: ins.filter(x => x.status === 'reinspect').length, color: RED }, { name: 'Matched record', value: done.length - disc.length, color: GREEN }, { name: 'Discrepancy', value: disc.length, color: '#7C5CE6' }]} source="Inspection register (mock)" />
      <Card title="Next inspections" right={<Link to="/inspections" className="btn sm primary" data-tour="primary">Open list</Link>}>{open.map(x => { const i = s.interventions.find(y => y.id === x.interventionId)!; return <div key={x.id} className="row between" style={{ padding: '.45rem 0', borderBottom: '1px solid var(--border)' }}><span className="small"><b>{i.title}</b><br /><span className="xs muted">{x.id} · due {fmtDate(x.dueAt)}</span></span><Badge tone={x.status === 'reinspect' ? 'crit' : 'warn'}>{x.status === 'reinspect' ? 'Re-inspect' : 'Assigned'}</Badge></div>; })}{!open.length && <p className="muted small">All inspections complete.</p>}</Card></div></>);
}
