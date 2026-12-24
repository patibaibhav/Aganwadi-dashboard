import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, Camera, ChevronLeft, ChevronRight, Mic, Save, Sparkles } from 'lucide-react';
import { useScoped } from '../access';
import { Badge, Callout, Card, Col, DataTable, DocBadge, Empty, EligBadge, Field, InfoTip, KV, Modal, PageHead, PageSkeleton, Progress, Radios, Source, SuccessModal, Tabs, TabPanel, TextField, Timeline, toast, useLoading } from '../ui';
import { RULE_VERSION, centreName, schemeById, screen } from '../data/ref';
import { fmtDate, inr, ageText, today } from '../util';
import { IntTable, lastMeasure } from '../parts';
import { saveAssessment, isClosed } from '../store';
import type { Answers, Gap, Household } from '../types';
import { OcrModal, VoiceModal } from './assist';

const asBadge = (st?: string) => st === 'approved' ? <Badge tone="ok">Approved</Badge> : st === 'forwarded' ? <Badge tone="info">With CDPO</Badge> : st === 'submitted' ? <Badge tone="info">With supervisor</Badge> : st === 'returned' ? <Badge tone="crit">Returned for correction</Badge> : st === 'draft' ? <Badge tone="warn">Draft saved</Badge> : <Badge tone="neutral">Not yet assessed</Badge>;

export function HouseholdList() {
  const { p, s, d } = useScoped(); const go = useNavigate(); const loading = useLoading(250); const [st, setSt] = useState('all');
  if (loading) return <PageSkeleton />;
  const rows = d.households.filter(h => st === 'all' || (s.assessments.find(a => a.id === h.assessmentId)?.status ?? 'none') === st);
  const cols: Col<Household>[] = [
    { key: 'h', header: 'Household', sort: h => h.guardianName, exp: h => h.guardianName, render: h => <div><b>{h.guardianName}</b><br /><span className="xs muted">{h.id} · {h.village}</span></div> },
    { key: 'c', header: 'Centre', sort: h => h.centreId, exp: h => centreName(h.centreId), render: h => <span className="small">{centreName(h.centreId)}</span> },
    { key: 'm', header: 'Members', sort: h => h.members.length, exp: h => String(h.members.length), render: h => `${h.members.length} (${h.members.filter(x => x.childId).length} enrolled children)` },
    { key: 'a', header: 'Assessment', sort: h => s.assessments.find(a => a.id === h.assessmentId)?.status ?? 'z', exp: h => s.assessments.find(a => a.id === h.assessmentId)?.status ?? 'none', render: h => asBadge(s.assessments.find(a => a.id === h.assessmentId)?.status) },
    { key: 'i', header: 'Open cases', sort: h => s.interventions.filter(i => i.householdId === h.id && !isClosed(i)).length, exp: h => String(s.interventions.filter(i => i.householdId === h.id && !isClosed(i)).length), render: h => { const n = s.interventions.filter(i => i.householdId === h.id && !isClosed(i)).length; return n ? <Badge tone="prim">{n} open</Badge> : <span className="muted small">None</span>; } },
  ];
  return (<><PageHead title="Households" sub="Households linked to enrolled children in your scope. Open a household to see all family members, assessments and cases in one place." />
    <DataTable rows={rows} cols={cols} rowKey={h => h.id} onRow={h => go('/households/' + h.id)} search={h => `${h.guardianName} ${h.headName} ${h.id} ${h.village}`} exportName="households" canExport={p.role === 'dswo' || p.role === 'cdpo'}
      filters={<select aria-label="Filter by assessment status" value={st} onChange={e => setSt(e.target.value)}><option value="all">All assessment states</option><option value="none">Not yet assessed</option><option value="draft">Draft</option><option value="submitted">With supervisor</option><option value="returned">Returned</option><option value="forwarded">With CDPO</option><option value="approved">Approved</option></select>} mobileTitle={h => <span>{h.guardianName}<br /><span className="xs muted">{h.id}</span></span>} /></>);
}

export function HouseholdProfile() {
  const { id } = useParams(); const { p, s, d } = useScoped(); const [tab, setTab] = useState('overview'); const loading = useLoading(250);
  const h = d.households.find(x => x.id === id);
  if (loading) return <PageSkeleton />;
  if (!h) return <Empty title="Household not available">This household is not in your permitted scope.</Empty>;
  const kids = s.children.filter(c => c.householdId === h.id); const ints = d.interventions.filter(i => i.householdId === h.id); const open = ints.filter(i => !isClosed(i));
  const as = s.assessments.find(a => a.id === h.assessmentId); const visits = s.visits.filter(v => v.householdId === h.id);
  const showSocio = ['aww', 'ls', 'cdpo', 'dswo'].includes(p.role);
  const gapsList = as?.gaps ?? [];
  const tabs = [{ id: 'overview', label: 'Overview' }, { id: 'members', label: 'Family Members' }, { id: 'assess', label: 'Assessments' }, { id: 'schemes', label: 'Schemes & Benefits' }, { id: 'ints', label: 'Interventions', badge: <Badge tone="prim">{ints.length}</Badge> }, { id: 'docs', label: 'Documents' }, { id: 'visits', label: 'Visits' }, { id: 'history', label: 'History' }];
  const hist = [...ints.flatMap(i => i.timeline.map(t => ({ ...t, text: `[${i.id}] ${t.text}` }))), ...(as?.notes ?? []).map(n => ({ at: n.at, actor: n.by, role: n.role.toUpperCase(), text: `Assessment ${n.action}: ${n.text}`, kind: 'action' as const }))];
  return (
    <>
      <div className="card profile-card mb">
        <div className="row between wrap"><div><h1>{h.guardianName} household</h1><p className="muted small">{h.id} · {h.address} · {centreName(h.centreId)}</p>
          <div className="tag-row mt-s">{asBadge(as?.status)}<Badge tone="outline">{h.members.length} members</Badge><Badge tone="outline">{kids.length} enrolled children</Badge>{open.length > 0 && <Badge tone="prim">{open.length} open case(s)</Badge>}{ints.some(i => i.flag === 'reopened') && <Badge tone="crit" icon={<AlertTriangle size={12} />}>Reopened case</Badge>}</div></div>
          <div className="row wrap">{p.role === 'aww' && <Link className="btn primary" to={`/households/${h.id}/assess`} data-tour="primary">{as?.status === 'returned' ? 'Fix returned assessment' : as?.status === 'draft' ? 'Continue assessment' : as ? 'View / update assessment' : 'Start household assessment'}</Link>}{p.role === 'aww' && <Link className="btn" to={`/visits/new?hh=${h.id}`}>Plan / record visit</Link>}</div></div>
        <div className="grid g3 mt"><div><span className="muted small bold">Major welfare gaps</span><ul className="small" style={{ margin: '.2rem 0 0', paddingLeft: '1.1rem' }}>{gapsList.length ? gapsList.map(g => <li key={g.key}>{g.title} {g.confidence === 'unknown' && <span className="muted">(unknown)</span>}</li>) : <li className="muted">None recorded yet</li>}</ul></div>
          <div><span className="muted small bold">Pending actions</span><ul className="small" style={{ margin: '.2rem 0 0', paddingLeft: '1.1rem' }}>{open.filter(i => i.flag || i.stage === 7 || i.stage === 3).slice(0, 3).map(i => <li key={i.id}>{i.title}: {i.flag ? i.flag.replace('_', ' ') : i.stage === 7 ? 'documents needed' : 'awaiting review'}</li>)}{!open.some(i => i.flag || i.stage === 7 || i.stage === 3) && <li className="muted">None</li>}</ul></div>
          <div><span className="muted small bold">Ongoing cases</span><ul className="small" style={{ margin: '.2rem 0 0', paddingLeft: '1.1rem' }}>{open.slice(0, 4).map(i => <li key={i.id}><Link to={'/interventions/' + i.id}>{i.title}</Link> — {i.stage}/13</li>)}{!open.length && <li className="muted">None</li>}</ul></div></div>
      </div>
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'overview' && <TabPanel id="overview"><div className="split"><div className="col gap-l">
        <Card title="Living conditions & amenities" tip={<InfoTip title="Where does this come from?" source="Household assessment (local collection by AWW)" updated={fmtDate(as?.submittedAt)}>Answers are recorded during the assessment and are not verified until a department checks them.</InfoTip>}>
          {showSocio ? <KV rows={[['House type', h.houseType ?? 'Not yet recorded'], ['Toilet', h.toilet ?? 'Not yet recorded'], ['Drinking water', h.water ?? 'Not yet recorded'], ['Ration card', h.rationCard ?? 'Not yet recorded'], ['Annual income', h.income ? inr(h.income) : <Badge tone="warn">Unknown</Badge>]]} /> : <Callout tone="warn">Socio-economic details are restricted for your role.</Callout>}
          <p className="xs muted mt-s"><Source kind="local" /> <Source kind="unverified" /></p></Card>
        <Card title="Enrolled children">{kids.map(c => <div key={c.id} className="row between" style={{ padding: '.5rem 0', borderBottom: '1px solid var(--border)' }}><div><Link to={'/children/' + c.id} className="bold">{c.name}</Link><br /><span className="small muted">{ageText(c.dob)} · last {lastMeasure(c)?.weightKg} kg on {fmtDate(lastMeasure(c)?.date)}</span></div>{c.flag ? <Badge tone="warn">Follow-up</Badge> : <Badge tone="ok">OK</Badge>}</div>)}</Card></div>
        <Card title="Quick facts"><KV rows={[['Guardian', h.guardianName], ['Phone (masked)', h.guardianPhone], ['Village', h.village], ['Centre', centreName(h.centreId)], ['Latest assessment', as ? fmtDate(as.submittedAt) : '—']]} /></Card></div></TabPanel>}
      {tab === 'members' && <TabPanel id="members"><div className="tw"><table><thead><tr><th>Name</th><th>Relation</th><th>Age</th><th>Notes</th></tr></thead><tbody>{h.members.map(m => <tr key={m.name}><td>{m.childId ? <Link to={'/children/' + m.childId}><b>{m.name}</b></Link> : <b>{m.name}</b>}</td><td>{m.relation}</td><td>{m.age}</td><td><div className="tag-row">{m.tags.map(t => <Badge key={t} tone={t === 'Enrolled' ? 'ok' : 'outline'}>{t}</Badge>)}</div></td></tr>)}</tbody></table></div></TabPanel>}
      {tab === 'assess' && <TabPanel id="assess">{as ? <div className="col"><Card title={`Assessment ${as.id}`} right={asBadge(as.status)}><p className="small muted">Rule set: {as.ruleVersion}. Screening results are <b>not</b> official eligibility decisions.</p>
        {as.gaps.length > 0 && <div className="tw mt-s"><table><thead><tr><th>Possible gap</th><th>Why it was identified</th><th>Confidence</th></tr></thead><tbody>{as.gaps.map(g => <tr key={g.key}><td><b>{g.title}</b><br /><span className="xs muted">{g.sector}</span></td><td className="small">{g.reason}{g.missing.length > 0 && <div className="xs muted">Missing: {g.missing.join(', ')}</div>}</td><td><EligBadge s={g.confidence === 'unknown' ? 'unknown' : 'potential'} /></td></tr>)}</tbody></table></div>}</Card>
        <Card title="Review trail"><ol className="tl">{as.notes.slice().reverse().map((n, i) => <li key={i} className={n.action.includes('Returned') ? 'issue' : 'verify'}><b className="small">{n.by}</b> <Badge tone="outline">{n.action}</Badge> <span className="muted xs">{fmtDate(n.at)}</span><div className="small">{n.text}</div></li>)}{!as.notes.length && <p className="muted small">No review activity yet.</p>}</ol></Card></div> : <Empty title="No assessment yet" action={p.role === 'aww' ? <Link className="btn primary" to={`/households/${h.id}/assess`}>Start household assessment</Link> : undefined}>Household assessments are completed by the Anganwadi worker.</Empty>}</TabPanel>}
      {tab === 'schemes' && <TabPanel id="schemes"><div className="tw"><table><thead><tr><th>Scheme</th><th>For</th><th>Eligibility status <InfoTip title="What does this mean?">Screening is simulated. Only the responsible department can officially verify eligibility.</InfoTip></th><th>Last checked</th><th>Next action</th></tr></thead><tbody>{ints.map(i => <tr key={i.id} className="click" onClick={() => window.location.hash = '#/interventions/' + i.id}><td><b>{schemeById(i.schemeId)?.name}</b><br /><span className="xs muted">Rule version: {i.eligibility.ruleVersion}</span></td><td className="small">{i.beneficiary}</td><td><EligBadge s={i.eligibility.status} /></td><td className="small">{fmtDate(i.eligibility.lastChecked)}</td><td className="small">{i.stage >= 13 ? 'Complete' : i.flag === 'not_eligible' ? 'None — reason documented' : i.eligibility.missing.length ? 'Provide: ' + i.eligibility.missing.join(', ') : i.requiredActions[0]}</td></tr>)}</tbody></table></div>{!ints.length && <Empty title="No scheme matches yet">Complete the household assessment to see potential scheme gaps.</Empty>}</TabPanel>}
      {tab === 'ints' && <TabPanel id="ints"><IntTable items={ints} p={p} pageSize={8} /></TabPanel>}
      {tab === 'docs' && <TabPanel id="docs"><Card title="Household documents" tip={<InfoTip title="Privacy">Only masked references are shown. Full images and ID numbers are not displayed to your role.</InfoTip>}><div className="tw"><table><thead><tr><th>Document</th><th>Status</th><th>Reference (masked)</th><th>Updated</th></tr></thead><tbody>{h.docs.map(x => <tr key={x.name}><td>{x.name}</td><td><DocBadge s={x.status} /></td><td>{x.ref ?? '—'}</td><td>{fmtDate(x.updated)}</td></tr>)}</tbody></table></div></Card></TabPanel>}
      {tab === 'visits' && <TabPanel id="visits">{visits.length ? <div className="col">{visits.map(v => <Card key={v.id} title={`${v.id} · ${fmtDate(v.date)}`} right={<Badge tone={v.status === 'planned' ? 'info' : v.status === 'draft' ? 'warn' : 'ok'}>{v.status}</Badge>}><p className="small">{v.purpose} — by {v.by}</p>{Object.entries(v.findings).map(([k, f]) => <p key={k} className="small mt-s"><b>{k}:</b> {f}</p>)}{v.observations && <p className="small muted mt-s">Observations: {v.observations}</p>}</Card>)}</div> : <Empty title="No visits recorded" />}</TabPanel>}
      {tab === 'history' && <TabPanel id="history"><Card title="Combined activity history"><Timeline events={hist} /></Card></TabPanel>}
    </>
  );
}

// ------------ Assessment wizard ------------
const STEPS = ['Family & income', 'Housing & amenities', 'Health & nutrition', 'Documents & review'];
export function AssessmentWizard() {
  const { id } = useParams(); const { p, s, d } = useScoped(); const go = useNavigate();
  const h = d.households.find(x => x.id === id); const as = s.assessments.find(a => a.id === h?.assessmentId);
  const [step, setStep] = useState(0); const [tried, setTried] = useState<Record<number, boolean>>({}); const [done, setDone] = useState<null | number>(null); const [assist, setAssist] = useState<null | 'ocr' | 'voice'>(null); const [confirm, setConfirm] = useState(false);
  const [a, setA] = useState<Answers>({});
  useEffect(() => { if (h) setA(as?.answers ?? { members: String(h.members.length), income: h.income ? String(h.income) : '', rationCard: h.rationCard, houseType: h.houseType, toilet: h.toilet, water: h.water }); if (as) setStep(Math.min(as.step ?? 0, 3)); }, [h?.id]);
  const kids = h ? s.children.filter(c => c.householdId === h.id) : [];
  const gaps: Gap[] = useMemo(() => (h ? screen(a, kids.map(c => ({ id: c.id, name: c.name, flagged: !!c.flag })), `${h.guardianName.split(' ').slice(-1)[0]} household`) : []), [a, h?.id]);
  if (!h) return <Empty title="Household not available">Open a household from your list.</Empty>;
  const set = (k: keyof Answers, v: string) => setA(x => ({ ...x, [k]: v }));
  const incomeUnknown = a.income === 'unknown';
  const errs: Record<number, Record<string, string>> = {
    0: { members: !/^\d+$/.test(a.members ?? '') || Number(a.members) < 1 || Number(a.members) > 25 ? 'Enter how many people live in the household, e.g. 5.' : '', income: incomeUnknown ? '' : !/^\d[\d,]*$/.test((a.income ?? '').replace(/₹/g, '').trim()) ? 'Enter yearly income in rupees using digits only, e.g. 85000 — or tick “Not known yet”.' : '', rationCard: !a.rationCard ? 'Please choose one option.' : '', elderly: !/^\d+$/.test(a.elderly ?? '') ? 'Enter a number (0 if none).' : '', widowDisabled: !a.widowDisabled ? 'Please choose one option.' : '' },
    1: { houseType: !a.houseType ? 'Please choose the house type.' : '', toilet: !a.toilet ? 'Please choose one option.' : '', water: !a.water ? 'Please choose the water source.' : '' },
    2: { immunisation: !a.immunisation ? 'Please choose one option.' : '', lowWeight: !a.lowWeight ? 'Please choose one option.' : '' },
    3: { birthCert: !a.birthCert ? 'Please choose one option.' : '', bank: !a.bank ? 'Please choose one option.' : '', incomeCert: !a.incomeCert ? 'Please choose one option.' : '' },
  };
  const stepErr = (n: number) => Object.values(errs[n]).filter(Boolean).length;
  const e = (n: number, k: string) => (tried[n] ? errs[n][k] : '');
  const next = () => { setTried(t => ({ ...t, [step]: true })); if (stepErr(step)) { toast('Please fix the highlighted answers first.', true); return; } setStep(step + 1); };
  const draft = () => { saveAssessment(p, h.id, a, [], step, false); toast('Draft saved. You can continue later, even offline.'); };
  const submit = () => { setTried(t => ({ ...t, [step]: true })); for (let n = 0; n < 4; n++) if (stepErr(n)) { setStep(n); setTried(t => ({ ...t, [n]: true })); toast('Some steps still have missing answers.', true); setConfirm(false); return; } saveAssessment(p, h.id, a, gaps, 3, true); setConfirm(false); setDone(gaps.length); };
  const sample = () => { setA({ members: String(h.members.length), income: '68000', rationCard: 'none', elderly: '0', widowDisabled: 'no', houseType: 'kutcha', toilet: 'no', water: 'open', electricity: 'yes', immunisation: 'no', lowWeight: kids.some(c => c.flag) ? 'yes' : 'no', birthCert: 'yes', bank: 'yes', incomeCert: 'no', notes: 'Family recently returned from seasonal work.' }); toast('Sample answers filled (demo shortcut). Review them before continuing.'); };
  const answered = Object.values(errs).flatMap(x => Object.values(x)).filter(v => !v).length; const total = Object.values(errs).flatMap(x => Object.values(x)).length;
  const yn = (k: keyof Answers, label: string, n: number, yes = 'Yes', no = 'No') => <Radios name={k} label={label} required value={a[k]} onChange={v => set(k, v)} options={[['yes', yes], ['no', no], ['unknown', 'Not sure']]} />;
  const err = (n: number, k: string) => e(n, k) ? <p className="err" role="alert"><AlertTriangle size={14} />{e(n, k)}</p> : null;
  return (
    <>
      <Link to={'/households/' + h.id} className="row small mb"><ChevronLeft size={16} />Back to household</Link>
      <PageHead title="Household assessment" sub={`${h.guardianName} household · ${h.id}. Answer in four short steps. You can save a draft at any time.`} actions={<><button className="btn" onClick={sample}><Sparkles size={16} />Fill sample answers</button><button className="btn" onClick={draft}><Save size={16} />Save as draft</button></>} />
      {as?.status === 'returned' && <Callout tone="crit"><b>Returned by supervisor:</b> {as.notes[as.notes.length - 1]?.text}</Callout>}
      <div className="card mt">
        <div className="row between small"><b>Step {step + 1} of 4 — {STEPS[step]}</b><span className="muted">{Math.round(answered / total * 100)}% answered</span></div><Progress v={answered / total * 100} label="Assessment completion" />
        <ol className="row wrap small" style={{ listStyle: 'none', padding: 0, margin: '.7rem 0 1rem' }}>{STEPS.map((x, i) => <li key={x}><button className={`btn sm ${i === step ? 'primary' : ''}`} onClick={() => i <= step || stepErr(step) === 0 ? setStep(i) : toast('Complete this step first.', true)} aria-current={i === step ? 'step' : undefined}>{i + 1}. {x}</button></li>)}</ol>
        {step === 0 && <div><div className="grid g2"><TextField id="mem" label="Number of household members" required value={a.members ?? ''} onChange={v => set('members', v)} placeholder="e.g. 5" hint="Count everyone who lives and eats together." inputMode="numeric" error={e(0, 'members')} />
          <div><TextField id="inc" label="Annual household income (₹)" required value={incomeUnknown ? '' : a.income ?? ''} onChange={v => set('income', v)} placeholder="e.g. ₹85,000" hint="Digits only. If the family does not know, tick the box." inputMode="numeric" error={e(0, 'income')} tip={<InfoTip title="Why do we ask?">Used by simulated screening rules. If unknown, we mark eligibility as “unknown” — never as “not eligible”.</InfoTip>} />
            <label className="chk" style={{ marginTop: '-.3rem' }}><input type="checkbox" checked={incomeUnknown} onChange={ev => set('income', ev.target.checked ? 'unknown' : '')} /><span>Not known yet</span></label></div></div>
          <div className="mt" /><Radios name="rc" label="Ration card status" required value={a.rationCard} onChange={v => set('rationCard', v)} options={[['phh', 'Has card — all members listed'], ['member_missing', 'Has card — member(s) missing'], ['none', 'No ration card'], ['unknown', 'Not sure']]} />{err(0, 'rationCard')}
          <div className="grid g2"><TextField id="eld" label="Members aged 60 or above" required value={a.elderly ?? ''} onChange={v => set('elderly', v)} placeholder="e.g. 1" hint="Enter 0 if none." inputMode="numeric" error={e(0, 'elderly')} /><div><Radios name="wd" label="Any widow or person with disability?" required value={a.widowDisabled} onChange={v => set('widowDisabled', v)} options={[['yes', 'Yes'], ['no', 'No']]} />{err(0, 'widowDisabled')}</div></div></div>}
        {step === 1 && <div><Radios name="ht" label="Type of house" required value={a.houseType} onChange={v => set('houseType', v)} options={[['kutcha', 'Kutcha (mud / thatch)'], ['semi', 'Semi-pucca'], ['pucca', 'Pucca (brick & concrete)']]} />{err(1, 'houseType')}
          <Radios name="to" label="Functional toilet in the house?" required value={a.toilet} onChange={v => set('toilet', v)} options={[['yes', 'Yes'], ['no', 'No']]} />{err(1, 'toilet')}
          <Radios name="wa" label="Main drinking-water source" required value={a.water} onChange={v => set('water', v)} options={[['tap', 'Tap connection'], ['handpump', 'Protected handpump nearby'], ['far', 'Safe source but far (>200 m)'], ['open', 'Open well / pond / stream']]} />{err(1, 'water')}
          <Radios name="el" label="Electricity connection" value={a.electricity} onChange={v => set('electricity', v)} options={[['yes', 'Yes'], ['no', 'No']]} /></div>}
        {step === 2 && <div>{yn('immunisation', 'Are all children’s immunisations up to date?', 2, 'Yes, up to date', 'No, some are due')}{err(2, 'immunisation')}
          {yn('lowWeight', 'Is any child’s weight below the expected range at the last measurement?', 2)}{err(2, 'lowWeight')}
          {kids.length > 0 && <Callout tone="info"><b>From records:</b> {kids.map(c => `${c.name}${c.flag ? ' — flagged: ' + c.flag.reason : ''}`).join('; ')}. <span className="xs">Source: mock import + local measurements.</span></Callout>}
          <Radios name="pg" label="Any pregnant or breastfeeding woman?" value={a.pregnant} onChange={v => set('pregnant', v)} options={[['yes', 'Yes'], ['no', 'No']]} /></div>}
        {step === 3 && <div><div className="row wrap mb"><button className="btn" onClick={() => setAssist('ocr')}><Camera size={16} />Capture document (OCR assist)</button><button className="btn" onClick={() => setAssist('voice')}><Mic size={16} />Speak notes (voice assist)</button></div>
          <div className="grid g3"><div><Radios name="bc" label="Birth certificate of children" required value={a.birthCert} onChange={v => set('birthCert', v)} options={[['yes', 'Available'], ['no', 'Not available']]} />{err(3, 'birthCert')}</div><div><Radios name="bk" label="Bank account" required value={a.bank} onChange={v => set('bank', v)} options={[['yes', 'Available'], ['no', 'Not available']]} />{err(3, 'bank')}</div><div><Radios name="ic" label="Income certificate" required value={a.incomeCert} onChange={v => set('incomeCert', v)} options={[['yes', 'Available'], ['no', 'Not available']]} />{err(3, 'incomeCert')}</div></div>
          <Field label="Notes (optional)" htmlFor="nt" hint="Anything the supervisor should know."><textarea id="nt" value={a.notes ?? ''} onChange={ev => set('notes', ev.target.value)} placeholder="e.g. Family recently moved from another village." /></Field>
          <Card title="Screening preview" className="flat tint" tip={<InfoTip title="What is this?">Simulated rules only. They show <b>possible</b> gaps to discuss and are not official decisions. Rule version: {RULE_VERSION}.</InfoTip>}>
            {gaps.length ? <ul className="col" style={{ listStyle: 'none', padding: 0, margin: 0 }}>{gaps.map(g => <li key={g.key} className="row between wrap" style={{ gap: '.5rem' }}><span><b>{g.title}</b> <span className="xs muted">· {g.sector}</span><br /><span className="small muted">{g.reason}</span></span><EligBadge s={g.confidence === 'unknown' ? 'unknown' : 'potential'} /></li>)}</ul> : <p className="muted small">No potential gaps found from the answers so far.</p>}</Card></div>}
        <div className="row between mt wrap"><button className="btn" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}><ChevronLeft size={16} />Back</button>
          <span className="row"><button className="btn" onClick={draft}><Save size={16} />Save draft</button>{step < 3 ? <button className="btn primary" onClick={next}>Next<ChevronRight size={16} /></button> : <button className="btn primary" onClick={() => { setTried({ 0: true, 1: true, 2: true, 3: true }); setConfirm(true); }}>Submit to Lady Supervisor</button>}</span></div>
      </div>
      {assist === 'ocr' && <OcrModal sample={[{ key: 'income', label: 'Annual income (₹)', value: '68000', confidence: 92 }, { key: 'holder', label: 'Name on certificate', value: h.guardianName, confidence: 71 }, { key: 'date', label: 'Issue date', value: '14/03/2026', confidence: 64 }]} onApply={v => { setA(x => ({ ...x, income: v.income, incomeCert: 'yes' })); toast('Values copied into the form as a draft. Please review them.'); }} onClose={() => setAssist(null)} />}
      {assist === 'voice' && <VoiceModal sample="Family has no toilet. Water is collected from the village pond. Mother says youngest child has fever on and off." onApply={t => set('notes', (a.notes ? a.notes + ' ' : '') + t)} onClose={() => setAssist(null)} />}
      {confirm && <Modal title="Submit assessment?" onClose={() => setConfirm(false)} footer={<><button className="btn" onClick={() => setConfirm(false)}>Review again</button><button className="btn primary" onClick={submit}>Yes, submit</button></>}><p>You are submitting <b>{gaps.length}</b> possible welfare gap(s) for <b>{h.guardianName} household</b>. The Lady Supervisor will review them. Nothing is final until the CDPO approves and a department verifies eligibility.</p></Modal>}
      {done !== null && <SuccessModal title="Assessment submitted" text={`${done} possible gap(s) sent to the Lady Supervisor for review. You can follow progress on the household page.`} onClose={() => go('/households/' + h.id)} />}
    </>
  );
}
export const _u = today;
