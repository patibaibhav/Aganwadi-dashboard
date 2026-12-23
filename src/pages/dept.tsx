import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useScoped } from '../access';
import { Badge, Card, Col, DataTable, DocBadge, PageHead, Stacked, PAL, toast, Empty, Callout } from '../ui';
import { personas } from '../data/ref';
import { isClosed, isOverdue, verifyDoc } from '../store';
import { DueBadge, IntTable, officerName } from '../parts';
import type { Intervention } from '../types';
import { AllocateModal, DecisionModal, DeliveryModal, EligibilityModal, RejectDocModal } from './actions';
import { fmtDate } from '../util';

export function Referrals() {
  const { p, d } = useScoped(); const [m, setM] = useState<Intervention | null>(null); const incoming = d.interventions.filter(i => i.stage === 5); const recent = d.interventions.filter(i => i.stage >= 6 && !isClosed(i)).slice(0, 8);
  const cols = [{ key: 'a', header: 'Action', render: (i: Intervention) => <button className="btn sm primary" onClick={e => { e.stopPropagation(); setM(i); }}>Allocate</button> }];
  return (<><PageHead title="Incoming referrals" sub="Approved cases waiting for a designated officer. Urgent medical referrals appear first." />
    <IntTable items={[...incoming].sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent) || a.dueAt.localeCompare(b.dueAt))} p={p} extra={cols} pageSize={8} />
    {!incoming.length && <Callout tone="ok">All referrals allocated. New CDPO approvals will appear here instantly.</Callout>}
    <h2 className="mt mb">Recently allocated</h2><IntTable items={recent} p={p} pageSize={5} />{m && <AllocateModal i={m} onClose={() => setM(null)} />}</>);
}
export function Assignments() {
  const { p, d } = useScoped(); const [m, setM] = useState<Intervention | null>(null); const go = useNavigate();
  const officers = personas.filter(x => x.role === 'officer' && x.dept === p.dept); const ints = d.interventions;
  const rows = officers.map(o => { const mine = ints.filter(i => i.assignedOfficerId === o.id); return { o, open: mine.filter(i => !isClosed(i)), over: mine.filter(isOverdue).length, pend: mine.filter(i => i.documents.some(x => x.status === 'review') && !isClosed(i)).length }; });
  const cols: Col<typeof rows[number]>[] = [{ key: 'o', header: 'Officer', sort: r => r.o.name, exp: r => r.o.name, render: r => <div><b>{r.o.name}</b><br /><span className="xs muted">{r.o.title}</span></div> }, { key: 'n', header: 'Open cases', sort: r => r.open.length, exp: r => String(r.open.length), render: r => r.open.length }, { key: 'v', header: 'Overdue', sort: r => r.over, exp: r => String(r.over), render: r => (r.over ? <Badge tone="crit">{r.over}</Badge> : '0') }, { key: 'p', header: 'Pending verifications', sort: r => r.pend, exp: r => String(r.pend), render: r => r.pend }];
  const unassigned = ints.filter(i => !i.assignedOfficerId && !isClosed(i));
  return (<><PageHead title="Assignments & workload" sub="Track each officer’s workload and reassign cases when needed." />
    <div className="grid g2"><Stacked title="Workload by officer" horizontal data={rows.map(r => ({ name: r.o.name, Open: r.open.length - r.over, Overdue: r.over }))} keys={[{ key: 'Open', color: PAL.blue }, { key: 'Overdue', color: PAL.red }]} source="Cases assigned in your department" /><DataTable rows={rows} cols={cols} rowKey={r => r.o.id} exportName="workload" canExport /></div>
    <h2 className="mt mb">Cases and current assignee</h2>
    <IntTable items={ints.filter(i => !isClosed(i))} p={p} pageSize={8} extra={[{ key: 'r', header: 'Reassign', render: i => i.stage >= 5 && i.stage <= 8 ? <button className="btn sm" onClick={e => { e.stopPropagation(); setM(i); }}>{i.assignedOfficerId ? 'Reassign' : 'Allocate'}</button> : <span className="muted xs">—</span> }]} />
    {unassigned.length > 0 && <p className="small muted mt-s">{unassigned.length} case(s) not yet allocated — see Incoming Referrals.</p>}{m && <AllocateModal i={m} onClose={() => setM(null)} />}{go.length < 0 && null}</>);
}
export function Verification() {
  const { p, d } = useScoped(); const [m, setM] = useState<{ k: string; i: Intervention; doc?: string } | null>(null); const mine = d.interventions.filter(i => !isClosed(i));
  const docs = mine.flatMap(i => i.documents.filter(x => (x.status === 'review' || x.status === 'available') && i.stage >= 6 && i.stage <= 8).map(x => ({ i, x })));
  const elig = mine.filter(i => i.stage === 6 && i.flag !== 'clarification'); const dec = mine.filter(i => i.stage === 8 && i.flag !== 'not_eligible'); const wait = mine.filter(i => i.flag === 'clarification' || (i.stage === 7 && i.documents.some(x => x.status === 'missing')));
  return (<><PageHead title="Verification" sub="Everything waiting for your official check: eligibility, documents and decisions." />
    <Card title={`Eligibility checks (${elig.length})`} className="mb">{elig.length ? elig.map(i => <div key={i.id} className="row between wrap" style={{ padding: '.4rem 0', borderBottom: '1px solid var(--border)' }}><span className="small"><b>{i.title}</b> · {i.id}{i.urgent && <> <Badge tone="crit">Urgent</Badge></>}<br /><span className="xs muted">{i.beneficiary}</span></span><span className="row"><DueBadge i={i} /><button className="btn sm primary" onClick={() => setM({ k: 'elig', i })} data-tour="primary">Check eligibility</button></span></div>) : <p className="muted small">None waiting.</p>}</Card>
    <Card title={`Documents to verify (${docs.length})`} className="mb">{docs.length ? <div className="tw"><table><thead><tr><th>Case</th><th>Document</th><th>Status</th><th>Reference</th><th /></tr></thead><tbody>{docs.map(({ i, x }) => <tr key={i.id + x.id}><td className="small"><b>{i.id}</b><br />{i.title}</td><td className="small">{x.name}</td><td><DocBadge s={x.status} /></td><td className="small">{x.ref ?? '—'}</td><td><div className="row"><button className="btn sm primary" onClick={() => { verifyDoc(p, i.id, x.id, true, ''); toast('Document verified.'); }}>Verify</button><button className="btn sm" onClick={() => setM({ k: 'rej', i, doc: x.id })}>Ask again</button></div></td></tr>)}</tbody></table></div> : <p className="muted small">No documents waiting.</p>}</Card>
    <Card title={`Official decisions (${dec.length})`} className="mb">{dec.length ? dec.map(i => <div key={i.id} className="row between wrap" style={{ padding: '.4rem 0', borderBottom: '1px solid var(--border)' }}><span className="small"><b>{i.title}</b> · {i.id}</span><button className="btn sm primary" onClick={() => setM({ k: 'dec', i })}>Record decision</button></div>) : <p className="muted small">None waiting.</p>}</Card>
    <Card title={`Waiting on the family (${wait.length})`}>{wait.length ? wait.map(i => <p key={i.id} className="small" style={{ padding: '.3rem 0' }}><b>{i.title}</b> · {i.id}<br /><span className="muted">{i.flag === 'clarification' ? 'Information requested: ' + i.eligibility.missing.join(', ') : 'Missing: ' + i.documents.filter(x => x.status === 'missing').map(x => x.name).join(', ')}</span></p>) : <Empty title="Nothing blocked" />}</Card>
    {m?.k === 'elig' && <EligibilityModal i={m.i} onClose={() => setM(null)} />}{m?.k === 'dec' && <DecisionModal i={m.i} onClose={() => setM(null)} />}{m?.k === 'rej' && <RejectDocModal i={m.i} docId={m.doc!} onClose={() => setM(null)} />}</>);
}
export function Delivery() {
  const { p, d } = useScoped(); const [m, setM] = useState<Intervention | null>(null); const due = d.interventions.filter(i => i.stage === 10); const wait = d.interventions.filter(i => i.stage === 11 || i.stage === 12);
  return (<><PageHead title="Delivery" sub="Record benefit delivery. Delivery is only a report — cases close after independent receipt confirmation." />
    <Card title={`Ready to deliver (${due.length})`} className="mb">{due.length ? due.map(i => <div key={i.id} className="row between wrap" style={{ padding: '.5rem 0', borderBottom: '1px solid var(--border)' }}><span className="small"><b>{i.title}</b> · {i.id}<br />{i.flag === 'reopened' ? <Badge tone="crit">Reopened — receipt disputed</Badge> : <span className="xs muted">Sanctioned</span>}<br /><span className="xs muted">{i.beneficiary}</span></span><span className="row"><DueBadge i={i} /><button className="btn sm primary" onClick={() => setM(i)} data-tour="primary">{i.flag === 'reopened' ? 'Record re-delivery' : 'Record delivery'}</button></span></div>) : <p className="muted small">Nothing to deliver.</p>}</Card>
    <Card title={`Delivered — awaiting independent confirmation (${wait.length})`}>{wait.length ? <div className="tw"><table><thead><tr><th>Case</th><th>Reported</th><th>Receipt</th><th>Stage</th></tr></thead><tbody>{wait.map(i => <tr key={i.id}><td className="small"><b>{i.id}</b><br />{i.title}</td><td className="small">{fmtDate(i.delivery?.at)}<br /><span className="xs muted">{i.delivery?.detail}</span></td><td><Badge tone="warn">{i.receipt?.status === 'confirmed' ? 'Confirmed — awaiting audit' : 'Awaiting confirmation'}</Badge></td><td className="small">{i.stage}/13</td></tr>)}</tbody></table></div> : <p className="muted small">None.</p>}</Card>
    {m && <DeliveryModal i={m} onClose={() => setM(null)} />}{[IntTable, officerName, isOverdue, p, DataTable, Stacked].length < 0 && null}</>);
}
