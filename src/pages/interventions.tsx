import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Check, CheckCircle2, Clock, LayoutGrid, List, Lock, Plus, Upload } from 'lucide-react';
import { canSeeClinical, canSeeInternal, hhLabel, useScoped } from '../access';
import { Badge, Callout, Card, DocBadge, EligBadge, Empty, Field, FlagBadge, InfoTip, KV, Modal, PageHead, PageSkeleton, PriorityBadge, Stepper, StageBadge, SuccessModal, Tabs, TabPanel, TextField, Timeline, toast, useLoading, Progress } from '../ui';
import { deptName, deptShort, eligHelp, flagPlain, officersOf, personas, schemeById, sectorList, STAGES } from '../data/ref';
import { addTask, isClosed, isOverdue, logAccess, verifyDoc } from '../store';
import { IntTable, DueBadge, officerName } from '../parts';
import { daysBetween, dmyToIso, fmtDate, today } from '../util';
import type { Intervention, Persona, RoleId, SectorName } from '../types';
import { AllocateModal, CdpoModal, ClarifyModal, DecisionModal, DeliveryModal, EligibilityModal, EscalateModal, FlagModal, LsReviewModal, ReceiptModal, RejectDocModal, UploadModal } from './actions';

const group = (i: Intervention) => (isClosed(i) ? 'closed' : i.stage <= 4 ? 'review' : i.stage <= 8 ? 'dept' : 'delivery');
const mask = (n: string) => n.split(' ').map(w => w[0] + '•'.repeat(Math.max(2, w.length - 1))).join(' ');

export function InterventionList() {
  const { p, s, d } = useScoped(); const go = useNavigate(); const [sp] = useSearchParams(); const loading = useLoading(250);
  const [sector, setSector] = useState<string>(sp.get('sector') ?? 'all'); const [status, setStatus] = useState(sp.get('status') ?? 'all'); const [pri, setPri] = useState('all'); const [who, setWho] = useState('all'); const [dl, setDl] = useState(sp.get('deadline') ?? 'all'); const [view, setView] = useState<'list' | 'cards'>('list'); const [dept] = useState(sp.get('dept') ?? 'all');
  const base = d.interventions.filter(i => dept === 'all' || i.dept === dept);
  const stageParam = sp.get('stage');
  const statusOk = (i: Intervention) => status === 'all' ? true : status === 'open' ? !isClosed(i) : status === 'attention' ? !!i.flag && !isClosed(i) : status === 'overdue' ? isOverdue(i) : group(i) === status;
  const deadlineOk = (i: Intervention) => dl === 'all' ? true : dl === 'overdue' ? isOverdue(i) : !isClosed(i) && daysBetween(today(), i.dueAt) <= 7 && daysBetween(today(), i.dueAt) >= 0;
  const rows = useMemo(() => base.filter(i => (sector === 'all' || i.sector === sector) && (pri === 'all' || i.priority === pri) && (who === 'all' || i.assignedOfficerId === who) && deadlineOk(i) && statusOk(i) && (!stageParam || i.stage === Number(stageParam))), [base, sector, pri, who, dl, status, stageParam]);
  if (loading) return <PageSkeleton />;
  const counts = (sec: string) => base.filter(i => sec === 'all' || i.sector === sec).length;
  const officers = Array.from(new Set(base.map(i => i.assignedOfficerId).filter(Boolean))) as string[];
  if (p.role === 'guardian') {
    return (<><PageHead title="Applications & interventions" sub="Every request made for your family, with simple progress and what you need to do next." />
      {rows.length ? <div className="col">{rows.map(i => <GuardianCard key={i.id} i={i} />)}</div> : <Empty title="No requests yet">When your Anganwadi worker records a need, it will appear here.</Empty>}</>);
  }
  return (
    <>
      <PageHead title={p.role === 'nodal' ? `${deptName[p.dept!]} cases` : p.role === 'officer' ? 'Assigned cases' : 'Interventions'} sub={p.role === 'nodal' ? 'Only cases belonging to your department are shown.' : 'Each intervention is one welfare gap with its own department, officer, deadline and closure conditions. One household can have many.'} actions={<div className="row" role="group" aria-label="View mode"><button className={`btn sm ${view === 'list' ? 'primary' : ''}`} onClick={() => setView('list')} aria-pressed={view === 'list'}><List size={14} />List</button><button className={`btn sm ${view === 'cards' ? 'primary' : ''}`} onClick={() => setView('cards')} aria-pressed={view === 'cards'}><LayoutGrid size={14} />Cards</button></div>} />
      <div className="row wrap mb" role="group" aria-label="Filter by sector">{['all', ...sectorList].map(sec => <button key={sec} className={`btn sm ${sector === sec ? 'primary' : ''}`} aria-pressed={sector === sec} onClick={() => setSector(sec)}>{sec === 'all' ? 'All permitted cases' : sec} <Badge tone={sector === sec ? 'outline' : 'neutral'}>{counts(sec)}</Badge></button>)}</div>
      {view === 'list' ? <IntTable items={rows} p={p} hhLabel={p.role === 'nodal' || p.role === 'officer' ? undefined : id => hhLabel(s, id)} pageSize={10}
        filters={<><select aria-label="Filter by status" value={status} onChange={e => setStatus(e.target.value)}><option value="all">All statuses</option><option value="open">Open</option><option value="review">In review (supervisor / CDPO)</option><option value="dept">With department</option><option value="delivery">Delivery & verification</option><option value="closed">Closed</option><option value="attention">Needs attention (flagged)</option><option value="overdue">Overdue</option></select>
          <select aria-label="Filter by priority" value={pri} onChange={e => setPri(e.target.value)}><option value="all">All priorities</option><option value="urgent">Urgent</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select>
          {officers.length > 0 && <select aria-label="Filter by assigned personnel" value={who} onChange={e => setWho(e.target.value)}><option value="all">All personnel</option>{officers.map(o => <option key={o} value={o}>{officerName(o)}</option>)}</select>}
          <select aria-label="Filter by deadline" value={dl} onChange={e => setDl(e.target.value)}><option value="all">Any deadline</option><option value="overdue">Overdue</option><option value="week">Due within 7 days</option></select></>} />
        : <div className="grid g3">{rows.slice(0, 30).map(i => <Card key={i.id} className="hover" onClick={() => go('/interventions/' + i.id)}><div className="row between"><b className="small">{i.id}</b><PriorityBadge p={i.priority} urgent={i.urgent} /></div><h3 className="mt-s">{i.title}</h3><p className="small muted">{p.role === 'collector' ? mask(i.beneficiary) : i.beneficiary}</p><div className="mt-s"><StageBadge i={i} /> <FlagBadge f={i.flag} /></div><div className="mt-s"><DueBadge i={i} /></div></Card>)}{!rows.length && <Empty title="No cases match">Try clearing filters.</Empty>}</div>}
    </>
  );
}

function GuardianCard({ i }: { i: Intervention }) {
  const go = useNavigate(); const st = STAGES.find(x => x.n === i.stage)!;
  const need = needFromFamily(i);
  return (
    <Card className="hover" onClick={() => go('/interventions/' + i.id)}>
      <div className="row between wrap"><h2>{i.title}</h2>{i.stage >= 13 ? <Badge tone="ok" icon={<Check size={12} />}>Completed</Badge> : i.flag === 'not_eligible' ? <Badge tone="neutral">Not eligible</Badge> : i.flag === 'reopened' ? <Badge tone="warn">Being re-checked</Badge> : need ? <Badge tone="warn" icon={<AlertTriangle size={12} />}>Action needed</Badge> : <Badge tone="prim">In progress</Badge>}</div>
      <p className="small muted">For: {i.beneficiary}</p>
      <div className="hstep" aria-hidden="true">{Array.from({ length: 12 }, (_, k) => <i key={k} className={i.stage > k + 1 || i.stage >= 13 ? 'd' : i.stage === k + 1 ? 'c' : ''} />)}</div>
      <p className="small"><b>Now:</b> {i.flag ? flagPlain[i.flag] : st.plain}.</p>{need && <p className="small mt-s"><b>What you need to do:</b> {need}</p>}
    </Card>
  );
}
function needFromFamily(i: Intervention): string {
  if (i.flag === 'not_eligible') return '';
  if (i.stage === 7) { const m = i.documents.filter(d => d.status === 'missing'); return m.length ? `Give us: ${m.map(d => d.name).join(', ')}.` : ''; }
  if (i.flag === 'clarification') return `Tell us: ${i.eligibility.missing.join(', ') || 'a little more information'}.`;
  if (i.stage === 11 && i.receipt?.status === 'pending') return 'Tell us if you received it.';
  return '';
}

function AddTaskModal({ i, onClose }: { i: Intervention; onClose: () => void }) {
  const { p } = useScoped(); const [title, setTitle] = useState(''); const [due, setDue] = useState('27/12/2026'); const [to, setTo] = useState<RoleId>(p.role === 'officer' || p.role === 'nodal' ? 'aww' : 'aww'); const [tried, setTried] = useState(false); const [done, setDone] = useState(false);
  const iso = dmyToIso(due); const e1 = title.trim().length < 5 ? 'Describe the task (at least 5 characters).' : ''; const e2 = !iso ? 'Enter the date as DD/MM/YYYY.' : iso < today() ? 'The due date cannot be in the past.' : '';
  if (done) return <SuccessModal title="Task assigned" text="The assignee was notified. The task is linked to this case." onClose={onClose} />;
  return <Modal title="Assign follow-up task" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={() => { setTried(true); if (e1 || e2) return; addTask(p, { title, toRole: to, householdId: i.householdId, interventionId: i.id, due: iso!, kind: 'follow' }); setDone(true); }}>Assign task</button></>}>
    <TextField id="tt" label="Task" required value={title} onChange={setTitle} placeholder="e.g. Help family obtain birth certificate" error={tried ? e1 : ''} />
    <Field label="Assign to" required htmlFor="tr"><select id="tr" value={to} onChange={e => setTo(e.target.value as RoleId)}><option value="aww">Anganwadi Worker</option><option value="ls">Lady Supervisor</option></select></Field>
    <TextField id="td" label="Due date" required value={due} onChange={setDue} placeholder="DD/MM/YYYY" hint="DD/MM/YYYY" error={tried ? e2 : ''} /></Modal>;
}

export function InterventionDetail() {
  const nav = useNavigate(); const { id } = useParams(); const { p, s, d } = useScoped(); const [tab, setTab] = useState('summary'); const [modal, setModal] = useState<string | null>(null); const [drill, setDrill] = useState(false); const loading = useLoading(250);
  const i = d.interventions.find(x => x.id === id);
  if (loading) return <PageSkeleton />;
  if (!i) return <Empty title="Case not available">This case is outside your permitted scope. Departments only see their own cases, and guardians only their own family’s.</Empty>;
  if (p.role === 'guardian') return <GuardianCase i={i} />;
  const sc = schemeById(i.schemeId)!; const hh = s.households.find(h => h.id === i.householdId)!; const tasks = s.tasks.filter(t => t.interventionId === i.id); const visits = s.visits.filter(v => v.interventionIds.includes(i.id));
  const ins = s.inspections.find(x => x.interventionId === i.id); const as = s.assessments.find(a => a.id === i.assessmentId);
  const masked = p.role === 'collector' && !drill; const mine = p.role === 'officer' && i.assignedOfficerId === p.id; const sameDept = (p.role === 'nodal' || p.role === 'officer') && p.dept === i.dept;
  const closed = isClosed(i); const over = isOverdue(i);
  const conds = [i.stage > 8 && i.flag !== 'not_eligible', i.stage > 10, i.stage > 11 && i.receipt?.status === 'confirmed', !!i.auditDone || i.stage >= 13];
  const ms = [['Eligibility assessment', i.deadlines.eligibility, i.stage > 6], ['Document submission', i.deadlines.documents, i.stage > 7], ['Official verification', i.deadlines.verification, i.stage > 8], ['Benefit delivery', i.deadlines.delivery, i.stage > 10], ['Independent receipt confirmation', i.deadlines.receipt, i.stage > 11], ...(i.deadlines.revalidation ? [['Revalidation (recurring)', i.deadlines.revalidation, false] as [string, string, boolean]] : [])] as [string, string, boolean][];
  const acts: { l: string; k: string; primary?: boolean }[] = [];
  if (!closed) {
    if (p.role === 'ls' && i.stage === 3 && as && ['submitted'].includes(as.status)) acts.push({ l: 'Review assessment', k: 'ls', primary: true });
    if (p.role === 'cdpo' && i.stage === 4 && as) acts.push({ l: 'Approve & route', k: 'cdpo', primary: true });
    if (p.role === 'nodal' && sameDept && i.stage === 5) acts.push({ l: 'Allocate to officer', k: 'alloc', primary: true });
    if (p.role === 'nodal' && sameDept && i.stage >= 6 && i.stage <= 8) acts.push({ l: 'Reassign officer', k: 'alloc' });
    if (mine && i.stage === 6 && i.flag !== 'clarification') acts.push({ l: 'Check eligibility', k: 'elig', primary: true });
    if (mine && i.stage === 6 && i.flag === 'clarification') acts.push({ l: 'Re-check eligibility', k: 'elig' });
    if (mine && i.stage === 8) acts.push({ l: 'Record official decision', k: 'decision', primary: true });
    if (mine && i.stage === 10) acts.push({ l: i.flag === 'reopened' ? 'Record re-delivery' : 'Record benefit delivery', k: 'deliver', primary: true });
    if ((p.role === 'aww' || p.role === 'ls') && i.stage === 11 && i.receipt?.status === 'pending') { acts.push({ l: 'Confirm receipt (checker)', k: 'rok', primary: true }); acts.push({ l: 'Report a problem', k: 'rno' }); }
    if ((p.role === 'aww') && i.flag === 'clarification') acts.push({ l: 'Provide information', k: 'clarify', primary: true });
    if (p.role === 'aww' && i.flag === 'returned' && as) acts.push({ l: 'Fix assessment', k: 'fix', primary: true });
    if (mine && i.flag !== 'on_hold') acts.push({ l: 'Put on hold', k: 'hold' }); if (mine && i.flag === 'on_hold') acts.push({ l: 'Resume case', k: 'resume', primary: true });
    if (mine && !['unable_contact'].includes(i.flag ?? '')) acts.push({ l: 'Unable to contact', k: 'unable' });
    if (['cdpo', 'nodal', 'officer', 'collector', 'dswo'].includes(p.role) && (sameDept || ['cdpo', 'collector', 'dswo'].includes(p.role))) acts.push({ l: p.role === 'collector' ? 'Escalate unresolved issue' : 'Escalate', k: 'esc' });
    if (['ls', 'cdpo', 'nodal', 'officer'].includes(p.role)) acts.push({ l: 'Assign follow-up task', k: 'task' });
  }
  if (p.role === 'auditor' && ins) acts.push({ l: 'Open inspection', k: 'insp', primary: true });
  const run = (k: string) => { if (k === 'fix') nav(`/households/${i.householdId}/assess`); else if (k === 'insp') nav('/inspections/' + ins!.id); else if (k === 'resume') setModal('resume'); else setModal(k); };
  const tabs = [{ id: 'summary', label: 'Summary' }, { id: 'elig', label: 'Eligibility & Documents' }, { id: 'tasks', label: 'Tasks & Visits', badge: <Badge tone="outline">{tasks.length + visits.length}</Badge> }, { id: 'delivery', label: 'Delivery & Verification' }, { id: 'timeline', label: 'Timeline & Audit' }];
  const esc = s.escalations.filter(e => e.interventionId === i.id);
  return (
    <>
      <div className="card profile-card mb">
        <div className="row between wrap" style={{ alignItems: 'flex-start' }}>
          <div><div className="tag-row"><b className="small">{i.id}</b><Badge tone="outline">{i.sector}</Badge><PriorityBadge p={i.priority} urgent={i.urgent} /><StageBadge i={i} /><FlagBadge f={i.flag} />{over && <Badge tone="crit" icon={<Clock size={12} />}>Overdue</Badge>}</div>
            <h1 className="mt-s">{i.title}</h1><p className="muted small">Beneficiary: <b>{masked ? mask(i.beneficiary) : i.beneficiary}</b> · {scDept(i)} · Created {fmtDate(i.createdAt)}</p></div>
          <div className="row wrap" data-tour="primary">{acts.map(a => <button key={a.k + a.l} className={`btn ${a.primary ? 'primary' : ''}`} onClick={() => run(a.k)}>{a.l}</button>)}{!acts.length && !closed && <span className="small muted">No action required from your role right now.</span>}</div></div>
        {i.urgent && !closed && <div className="mt"><Callout tone="crit"><b>Immediate-priority medical workflow.</b> Urgent medical referrals use a separate fast track: target {`${i.dueAt === i.createdAt ? 'same day' : 'within 24 hours'}`} (due {fmtDate(i.dueAt)}), supervisor and CDPO are alerted at once.</Callout></div>}
        {p.role === 'collector' && !drill && <div className="mt"><Callout tone="warn"><Lock size={16} /> <b>Privacy:</b> personal details are hidden by default for your role. <button className="btn sm" onClick={() => setModal('drill')}>Request permitted drill-down</button></Callout></div>}
        {i.flag && i.flag !== 'escalated' && <div className="mt"><Callout tone={i.flag === 'not_eligible' ? 'info' : 'warn'}><b>{i.flag === 'reopened' ? 'Reopened:' : 'Status:'}</b> {flagPlain[i.flag]}. {i.flag === 'reopened' && i.receipt?.note && <>Reason: “{i.receipt.note}”. The earlier delivery record is preserved in the history.</>}{i.flag === 'not_eligible' && <> Reason: {i.decisionNote}</>}</Callout></div>}
      </div>
      <div className="split">
        <div><Tabs tabs={tabs} value={tab} onChange={setTab} />
          {tab === 'summary' && <TabPanel id="summary"><div className="col gap-l">
            <Card title="Reason for intervention"><p>{i.reason}</p>{as && <p className="small muted mt-s">From assessment {as.id} ({as.status}) · rule set {as.ruleVersion}</p>}</Card>
            <Card title="Relevant household information">{['aww', 'ls', 'cdpo', 'dswo'].includes(p.role) || drill ? <KV rows={[['Household', <Link to={'/households/' + hh.id} key="l">{hh.guardianName} household · {hh.id}</Link>], ['Address', hh.address], ['Guardian phone', hh.guardianPhone], ['Members', `${hh.members.length}`]]} /> : p.role === 'collector' ? <p className="small muted">Hidden (aggregate view).</p> : <KV rows={[['Household ref.', hh.id], ['Village', hh.village], ['Guardian', hh.guardianName]]} />}</Card>
            <Card title="Required actions" tip={<InfoTip title="What are required actions?">Steps the responsible department must complete. They are scheme-specific.</InfoTip>}><ul className="col" style={{ listStyle: 'none', padding: 0, margin: 0 }}>{i.requiredActions.map((a, k) => { const done = i.stage > 6 + k * 1.2 && i.stage >= 8 + k; return <li key={a} className="row">{done ? <CheckCircle2 size={18} color="var(--ok)" /> : <span style={{ width: 18, height: 18, border: '2px solid var(--border)', borderRadius: '50%' }} aria-hidden="true" />}<span className={done ? 'muted' : ''}>{a}</span></li>; })}</ul></Card>
            <Card title="Assigned department & personnel"><KV rows={[['Department', deptName[i.dept]], ['Officer', officerName(i.assignedOfficerId)], ['Nodal officer', personas.find(x => x.role === 'nodal' && x.dept === i.dept)?.name ?? '—'], ['Responsible authority', sc.office]]} /></Card>
            {canSeeInternal(p) && (i.internalNote || canSeeClinical(p, i.dept)) && <Card title="Internal notes" tip={<InfoTip title="Not shown to families">Internal officer comments are never shown in the guardian portal.</InfoTip>}>{i.internalNote && <p className="small">{i.internalNote}</p>}{i.clinicalNote && (canSeeClinical(p, i.dept) ? <p className="small mt-s"><Badge tone="info">Clinical — restricted</Badge> {i.clinicalNote}</p> : null)}</Card>}
            {i.clinicalNote && !canSeeClinical(p, i.dept) && <Callout tone="info"><Lock size={16} /> Clinical details exist for this case and are visible only to the Health department.</Callout>}
          </div></TabPanel>}
          {tab === 'elig' && <TabPanel id="elig"><div className="col gap-l">
            <Card title="Eligibility assessment" tip={<InfoTip title="What does this status mean?" source={`Simulated screening · ${i.eligibility.ruleVersion}`} updated={fmtDate(i.eligibility.lastChecked)}>{eligHelp[i.eligibility.status]}</InfoTip>}>
              <div className="row wrap"><EligBadge s={i.eligibility.status} /><span className="small muted">Last checked {fmtDate(i.eligibility.lastChecked)} · rule version {i.eligibility.ruleVersion}</span></div>
              <Callout tone={i.eligibility.status === 'verified_eligible' || i.eligibility.status === 'approved' || i.eligibility.status === 'received' ? 'ok' : 'warn'}>{['potential', 'unknown', 'missing_info', 'pending_verification'].includes(i.eligibility.status) ? 'Screening result only — not an official eligibility determination. Missing information never means “not eligible”.' : 'Official status recorded by the responsible department.'}</Callout>
              <h3 className="mt">Why this match was identified</h3><ul className="small" style={{ paddingLeft: '1.1rem' }}>{i.eligibility.reasons.map(r => <li key={r}>{r}</li>)}</ul>
              <h3 className="mt-s">Scheme criteria</h3><ul className="small" style={{ paddingLeft: '1.1rem' }}>{sc.criteria.map(c => <li key={c}>{c}</li>)}</ul>
              {i.eligibility.missing.length > 0 && <><h3 className="mt-s">Missing information</h3><ul className="small" style={{ paddingLeft: '1.1rem' }}>{i.eligibility.missing.map(m => <li key={m}>{m}</li>)}</ul></>}
              <p className="small mt-s"><b>Responsible authority:</b> {sc.office} · <Link to={'/schemes/' + sc.id}>Open scheme guide</Link></p></Card>
            <Card title="Required documents" tip={<InfoTip title="Privacy">Only masked references are shown. Document images are not displayed in this prototype.</InfoTip>}>
              <div className="tw"><table><thead><tr><th>Document</th><th>Status</th><th>Reference (masked)</th><th>Updated</th><th><span className="sr">Actions</span></th></tr></thead><tbody>{i.documents.map(doc => <tr key={doc.id}><td><b className="small">{doc.name}</b>{doc.alt && <div className="xs muted">Alternative accepted: {doc.alt}</div>}</td><td><DocBadge s={doc.status} /></td><td className="small">{doc.ref ?? '—'}</td><td className="small">{fmtDate(doc.updated)}</td>
                <td><div className="row wrap">{(doc.status === 'missing' || doc.status === 'expired') && ['aww'].includes(p.role) && !closed && <button className="btn sm" onClick={() => setModal('up:' + doc.id)}><Upload size={14} />Upload for family</button>}
                  {mine && (doc.status === 'review' || doc.status === 'available') && i.stage >= 6 && i.stage <= 8 && !closed && <><button className="btn sm primary" onClick={() => { verifyDoc(p, i.id, doc.id, true, ''); toast('Document verified.'); }}>Verify</button><button className="btn sm" onClick={() => setModal('rej:' + doc.id)}>Ask again</button></>}</div></td></tr>)}</tbody></table></div>
              {i.stage === 7 && <p className="small muted mt-s">Case stays at “Documents requested” until every required document is verified.</p>}</Card></div></TabPanel>}
          {tab === 'tasks' && <TabPanel id="tasks"><div className="col gap-l">
            <Callout><b>How these fit together:</b> this <b>intervention</b> is one welfare gap. <b>Tasks</b> are actions given to people. <b>Visits</b> are real household visits — one visit can cover several interventions, and one intervention can need several visits and tasks. A visit submission never closes a case by itself.</Callout>
            <Card title="Tasks" right={['ls', 'cdpo', 'nodal', 'officer'].includes(p.role) && !closed ? <button className="btn sm" onClick={() => setModal('task')}><Plus size={14} />Assign task</button> : undefined}>{tasks.length ? <div className="tw"><table><thead><tr><th>Task</th><th>For</th><th>Due</th><th>Status</th></tr></thead><tbody>{tasks.map(t => <tr key={t.id}><td className="small">{t.title}</td><td className="small">{t.toRole.toUpperCase()}</td><td className="small">{fmtDate(t.due)}</td><td><Badge tone={t.status === 'done' ? 'ok' : t.due < today() ? 'crit' : 'warn'}>{t.status === 'done' ? 'Done' : t.due < today() ? 'Overdue' : 'Open'}</Badge></td></tr>)}</tbody></table></div> : <p className="muted small">No tasks linked.</p>}</Card>
            <Card title="Field visits" right={['aww', 'officer'].includes(p.role) ? <Link className="btn sm" to={`/visits/new?hh=${i.householdId}&int=${i.id}`}>Plan / record visit</Link> : undefined}>{visits.length ? visits.map(v => <div key={v.id} style={{ padding: '.5rem 0', borderBottom: '1px solid var(--border)' }}><div className="row between"><b className="small">{v.id} · {fmtDate(v.date)}</b><Badge tone={v.status === 'planned' ? 'info' : v.status === 'draft' ? 'warn' : 'ok'}>{v.status}</Badge></div><p className="small">{v.purpose} · also covered: {v.interventionIds.filter(x => x !== i.id).join(', ') || 'only this case'}</p>{v.findings[i.id] && <p className="small muted">Finding for this case: {v.findings[i.id]}</p>}</div>) : <p className="muted small">No visits yet.</p>}</Card></div></TabPanel>}
          {tab === 'delivery' && <TabPanel id="delivery"><div className="col gap-l">
            <div className="grid g2"><Card title="Reported delivery" tip={<InfoTip title="Reported vs confirmed">“Reported” is what the department says. It does not close the case.</InfoTip>}>{i.delivery ? <KV rows={[['Reported by', i.delivery.by], ['Date', fmtDate(i.delivery.at)], ['Details', i.delivery.detail], ['Evidence ref.', i.delivery.evidence]]} /> : <p className="muted small">Not yet delivered.</p>}</Card>
              <Card title="Independent receipt confirmation">{i.receipt ? <><Badge tone={i.receipt.status === 'confirmed' ? 'ok' : i.receipt.status === 'disputed' ? 'crit' : 'warn'}>{i.receipt.status === 'confirmed' ? 'Confirmed by recipient / checker' : i.receipt.status === 'disputed' ? 'Disputed by family' : 'Awaiting confirmation'}</Badge><KV rows={[['By', i.receipt.by ?? '—'], ['Date', fmtDate(i.receipt.at)], ['Comment', i.receipt.note ?? '—']]} /></> : <p className="muted small">Starts after delivery is reported.</p>}</Card></div>
            <Card title="Closure conditions" tip={<InfoTip title="When can this case close?">Only when every condition is met. The 26-day overall timeline is an illustrative, configurable pilot target.</InfoTip>}><ul className="col" style={{ listStyle: 'none', padding: 0, margin: 0 }}>{i.closureConditions.map((c, k) => <li key={c} className="row">{conds[k] ? <CheckCircle2 color="var(--ok)" size={18} /> : <span style={{ width: 18, height: 18, border: '2px solid var(--border)', borderRadius: '50%' }} aria-hidden="true" />}<span>{c}</span></li>)}</ul></Card>
            {ins && <Card title="Independent inspection" right={<Badge tone={ins.status === 'completed' ? 'ok' : 'warn'}>{ins.status}</Badge>}><div className="grid g2"><div><h3>Original record</h3><KV rows={[['Delivered', ins.original.delivered], ['Date', fmtDate(ins.original.date)], ['By', ins.original.by]]} /></div><div><h3>Independent observation</h3>{ins.observed ? <KV rows={[['Observed', ins.observed.delivered], ['Date', fmtDate(ins.observed.date)], ['Matches record', ins.observed.matches && !ins.discrepancies.length ? <Badge tone="ok" key="m">Yes</Badge> : <Badge tone="crit" key="m">Discrepancy</Badge>]]} /> : <p className="muted small">Inspection pending.</p>}</div></div>{ins.discrepancies.length > 0 && <Callout tone="crit"><b>Discrepancies:</b> {ins.discrepancies.join('; ')}</Callout>}</Card>}</div></TabPanel>}
          {tab === 'timeline' && <TabPanel id="timeline"><div className="grid g2"><Card title="Case timeline"><Timeline events={i.timeline} /></Card><div className="col"><Card title="Verification history"><ol className="tl">{i.timeline.filter(t => t.kind === 'verify' || t.kind === 'done').map((t, k) => <li key={k} className={t.kind}><b className="small">{t.actor}</b> <span className="muted xs">{fmtDate(t.at)}</span><div className="small">{t.text}</div></li>)}</ol></Card>
            <Card title="Activity log (who did what, when)" tip={<InfoTip title="Audit trail">Original entries are never edited. Reopening a case adds new entries.</InfoTip>}>{s.logs.filter(l => l.target.includes(i.id)).length ? <ul className="small col" style={{ listStyle: 'none', padding: 0, margin: 0 }}>{s.logs.filter(l => l.target.includes(i.id)).map(l => <li key={l.id}><b>{l.actor}</b> <span className="muted">({l.role})</span> — {l.action}<br /><span className="xs muted">{fmtDateTimeShort(l.at)}</span></li>)}</ul> : <p className="muted small">No operational log entries beyond the timeline.</p>}</Card>
            {esc.length > 0 && <Card title="Escalations">{esc.map(e => <div key={e.id} className="small"><Badge tone={e.status === 'open' ? 'crit' : 'ok'}>{e.status}</Badge> {e.title}<br /><span className="xs muted">by {e.raisedBy} · {fmtDate(e.at)}</span></div>)}</Card>}</div></div></TabPanel>}
        </div>
        <aside className="col gap-l">
          <Card title="Lifecycle" tip={<InfoTip title="13-step lifecycle">Every case moves through the same steps. Side states (returned, on hold, escalated, reopened, unable to contact) appear as flags and do not delete history.</InfoTip>}><Stepper i={i} />{i.flag === 'not_eligible' && <p className="small muted mt-s">Closed: not eligible with documented reason.</p>}</Card>
          <Card title="Deadlines" tip={<InfoTip title="Illustrative pilot targets">Separate targets are tracked for each milestone. The overall {s.config.overallDays}-day target is a configurable pilot setting, not an official scheme deadline.</InfoTip>}>
            <ul className="col gap-s" style={{ listStyle: 'none', padding: 0, margin: 0 }}>{ms.map(([l, dt, done]) => <li key={l} className="row between small"><span>{l}</span>{done ? <Badge tone="ok" icon={<Check size={12} />}>Done</Badge> : dt < today() && !closed ? <Badge tone="crit">Overdue · {fmtDate(dt)}</Badge> : <span className="muted">{fmtDate(dt)}</span>}</li>)}</ul>
            <p className="xs muted mt-s">Overall target: {fmtDate(i.dueAt)}{i.urgent ? ' (urgent fast track: 24 hours)' : ` (${s.config.overallDays} days, configurable)`}</p>{!closed && <Progress v={Math.min(100, Math.max(0, (1 - daysBetween(today(), i.dueAt) / Math.max(1, daysBetween(i.createdAt, i.dueAt))) * 100))} tone={over ? 'crit' : undefined} label="Time elapsed" />}</Card>
        </aside>
      </div>
      {modal === 'ls' && as && <LsReviewModal asId={as.id} onClose={() => setModal(null)} />}{modal === 'cdpo' && as && <CdpoModal asId={as.id} onClose={() => setModal(null)} />}
      {modal === 'alloc' && <AllocateModal i={i} onClose={() => setModal(null)} />}{modal === 'elig' && <EligibilityModal i={i} onClose={() => setModal(null)} />}{modal === 'decision' && <DecisionModal i={i} onClose={() => setModal(null)} />}{modal === 'deliver' && <DeliveryModal i={i} onClose={() => setModal(null)} />}
      {modal === 'rok' && <ReceiptModal i={i} ok onClose={() => setModal(null)} />}{modal === 'rno' && <ReceiptModal i={i} ok={false} onClose={() => setModal(null)} />}{modal === 'clarify' && <ClarifyModal i={i} onClose={() => setModal(null)} />}
      {modal === 'hold' && <FlagModal i={i} flag="on_hold" onClose={() => setModal(null)} />}{modal === 'unable' && <FlagModal i={i} flag="unable_contact" onClose={() => setModal(null)} />}{modal === 'resume' && <FlagModal i={i} flag={undefined} onClose={() => setModal(null)} />}
      {modal === 'esc' && <EscalateModal i={i} onClose={() => setModal(null)} />}{modal === 'task' && <AddTaskModal i={i} onClose={() => setModal(null)} />}
      {modal?.startsWith('up:') && <UploadModal i={i} docId={modal.slice(3)} onClose={() => setModal(null)} />}{modal?.startsWith('rej:') && <RejectDocModal i={i} docId={modal.slice(4)} onClose={() => setModal(null)} />}
      {modal === 'drill' && <DrillModal i={i} p={p} onClose={ok => { setModal(null); if (ok) setDrill(true); }} />}
    </>
  );
}
const scDept = (i: Intervention) => deptShort[i.dept];
const fmtDateTimeShort = (x: string) => fmtDate(x) + (x.length > 10 ? ' ' + x.slice(11, 16) : '');
function DrillModal({ i, p, onClose }: { i: Intervention; p: Persona; onClose: (ok: boolean) => void }) {
  const [r, setR] = useState(''); const [t, setT] = useState(false);
  return <Modal title="Request permitted drill-down" onClose={() => onClose(false)} footer={<><button className="btn" onClick={() => onClose(false)}>Cancel</button><button className="btn primary" onClick={() => { setT(true); if (r.trim().length < 8) return; logAccess(p, i.id, r); onClose(true); }}>Show details (logged)</button></>}>
    <Callout tone="warn">In production this requires explicit authorisation. Access is recorded in the audit log.</Callout><div className="mt" /><Field label="Purpose of access" required htmlFor="dr" error={t && r.trim().length < 8 ? 'Please state the purpose (at least 8 characters).' : ''}><textarea id="dr" value={r} onChange={e => setR(e.target.value)} placeholder="e.g. Reviewing escalated overdue case" /></Field></Modal>;
}

// ---------- Guardian simplified case page ----------
function GuardianCase({ i }: { i: Intervention }) {
  const { p } = useScoped(); const [modal, setModal] = useState<string | null>(null); const st = STAGES.find(x => x.n === i.stage)!; const need = needFromFamily(i);
  const public_ = i.timeline.filter(t => !['Screening rules'].includes(t.actor) || true).filter(t => t.kind !== 'system' || t.stage === 13);
  return (
    <>
      <Link to="/interventions" className="small">← All requests</Link>
      <div className="card profile-card mt-s"><h1>{i.title}</h1><p className="muted">For: {i.beneficiary}</p>
        <div className="mt-s">{i.stage >= 13 ? <Badge tone="ok" icon={<Check size={12} />}>Completed and checked</Badge> : i.flag === 'not_eligible' ? <Badge tone="neutral">Not eligible under current rules</Badge> : i.flag === 'reopened' ? <Badge tone="warn">We are re-checking this</Badge> : <Badge tone="prim">In progress</Badge>}</div>
        <p className="mt-s"><b>Where we are:</b> {i.flag ? flagPlain[i.flag] : st.plain}.</p></div>
      {need && <div className="mt"><Callout tone="warn"><b>What you need to do:</b> {need}</Callout></div>}
      {i.flag === 'not_eligible' && <div className="mt"><Callout><b>Why:</b> {i.decisionNote}. If you think this is wrong, use “Request assistance”. Your Anganwadi worker can help you ask for a review.</Callout></div>}
      <div className="grid g2 mt">
        <Card title="Progress"><Stepper i={i} plain /></Card>
        <div className="col gap-l">
          {i.stage === 7 && <Card title="Documents">{i.documents.map(doc => <div key={doc.id} className="row between" style={{ padding: '.4rem 0', borderBottom: '1px solid var(--border)' }}><span className="small">{doc.name}</span><span className="row"><DocBadge s={doc.status} />{doc.status === 'missing' && <button className="btn sm" onClick={() => setModal('up:' + doc.id)}>Upload</button>}</span></div>)}</Card>}
          {i.stage === 11 && i.receipt?.status === 'pending' && <Card title="Did you receive it?" className="warn"><p className="small">The department says this was delivered{i.delivery ? ` on ${fmtDate(i.delivery.at)}` : ''}. Please tell us honestly — it helps us make sure every family gets what they are due.</p><div className="row wrap mt-s"><button className="btn primary lg" onClick={() => setModal('rok')}>Yes, I received it</button><button className="btn danger lg" onClick={() => setModal('rno')}>No, there is a problem</button></div></Card>}
          {i.flag === 'clarification' && <Card title="We need information"><p className="small">{i.eligibility.missing.join(', ')}</p><button className="btn primary mt-s" onClick={() => setModal('clarify')}>Reply</button></Card>}
          <Card title="What happens next"><p className="small">{i.stage >= 13 ? 'Nothing more is needed. Thank you!' : i.flag === 'reopened' ? 'An independent officer will check and may visit you. We will keep you updated.' : nextText(i)}</p></Card>
          <Card title="Updates"><Timeline events={i.timeline.filter(t => t.kind !== 'system' || t.stage === 13)} privacy /></Card>
          <button className="btn" onClick={() => setModal('help')}>Request assistance</button>
        </div></div>
      {modal === 'rok' && <ReceiptModal i={i} ok onClose={() => setModal(null)} />}{modal === 'rno' && <ReceiptModal i={i} ok={false} onClose={() => setModal(null)} />}{modal === 'clarify' && <ClarifyModal i={i} onClose={() => setModal(null)} />}{modal?.startsWith('up:') && <UploadModal i={i} docId={modal.slice(3)} onClose={() => setModal(null)} />}
      {modal === 'help' && <HelpModal onClose={() => setModal(null)} subject={i.title} p={p} />}
      {public_.length < 0 && null}
    </>
  );
}
import { guardianRequest } from '../store';
export function HelpModal({ onClose, subject, p }: { onClose: () => void; subject?: string; p: Persona }) {
  const [kind, setKind] = useState('Assistance request'); const [text, setText] = useState(subject ? `About “${subject}”: ` : ''); const [t, setT] = useState(false); const [done, setDone] = useState(false);
  const err = text.trim().length < 10 ? 'Please write a few words (at least 10 characters) so we can help.' : '';
  if (done) return <SuccessModal title="Request sent" text="Your Anganwadi worker has been notified and will contact you. No sensitive details are sent by SMS." onClose={onClose} />;
  return <Modal title="Ask for help" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={() => { setT(true); if (err) return; guardianRequest(p, kind.split(' ')[0] === 'Complaint' ? 'Complaint' : kind.split(' ')[0] === 'Correction' ? 'Correction' : 'Assistance', text); setDone(true); }}>Send</button></>}>
    <Field label="What would you like to do?" htmlFor="hk" required><select id="hk" value={kind} onChange={e => setKind(e.target.value)}><option>Assistance request</option><option>Correction request (wrong detail)</option><option>Complaint or dispute</option></select></Field>
    <Field label="Tell us in your own words" htmlFor="ht" required error={t ? err : ''}><textarea id="ht" value={text} onChange={e => setText(e.target.value)} placeholder="e.g. I need help getting my child’s birth certificate" /></Field></Modal>;
}
const nextText = (i: Intervention) => ({ 3: 'The supervisor will check the details.', 4: 'The project officer will approve your request.', 5: 'A department will assign an officer.', 6: 'An officer will check if you qualify. They may call you.', 7: 'Once we have your documents, the officer will decide.', 8: 'The officer will record the decision.', 10: 'The department will deliver the benefit and tell you.', 11: 'Please confirm that you received it.', 12: 'An independent officer will do a final check.' } as Record<number, string>)[i.stage] ?? 'We will keep you updated.';
export const _s: SectorName[] = [];
