import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Bell, Check, MessageSquare, Save, Send } from 'lucide-react';
import { hhLabel, noticesFor, useScoped } from '../access';
import { Badge, Callout, Card, Col, DataTable, Empty, Field, InfoTip, PageHead, SuccessModal, Tabs, TabPanel, TextField, toast, Radios } from '../ui';
import { completeTask, markRead, saveVisit, setUi, useUi } from '../store';
import { dmyToIso, fmtDate, fmtDT, today } from '../util';
import type { Task, Visit } from '../types';
import { IntTable } from '../parts';

const kindLabel: Record<Task['kind'], string> = { measure: 'Measurement', visit: 'Visit', docs: 'Documents', assessment: 'Assessment', receipt: 'Receipt check', follow: 'Follow-up', review: 'Review' };
export function Tasks() {
  const { p, s, d } = useScoped(); const go = useNavigate(); const [tab, setTab] = useState('open'); const [kind, setKind] = useState('all');
  const rows = d.tasks.filter(t => (tab === 'open' ? t.status === 'open' : t.status === 'done') && (kind === 'all' || t.kind === kind));
  const link = (t: Task) => t.interventionId ? '/interventions/' + t.interventionId : t.kind === 'assessment' && p.role === 'aww' ? `/households/${t.householdId}/assess` : t.kind === 'review' ? '/reviews' : t.childId ? '/children/' + t.childId : t.householdId ? '/households/' + t.householdId : '/';
  const cols: Col<Task>[] = [
    { key: 'd', header: 'Done', render: t => <input type="checkbox" aria-label={`Mark "${t.title}" ${t.status === 'done' ? 'not done' : 'done'}`} checked={t.status === 'done'} onChange={() => { completeTask(p, t.id); toast(t.status === 'done' ? 'Task reopened.' : 'Task marked done.'); }} style={{ width: '1.4rem', height: '1.4rem' }} /> },
    { key: 't', header: 'Task', sort: t => t.title, exp: t => t.title, render: t => <div><b className="small">{t.title}</b><br /><span className="xs muted">{t.householdId ? hhLabel(s, t.householdId) : ''} · from {t.by}</span></div> },
    { key: 'k', header: 'Type', sort: t => t.kind, exp: t => t.kind, render: t => <Badge tone="outline">{kindLabel[t.kind]}</Badge> },
    { key: 'due', header: 'Due', sort: t => t.due, exp: t => t.due, render: t => <Badge tone={t.status === 'done' ? 'ok' : t.due < today() ? 'crit' : t.due <= today() ? 'warn' : 'neutral'}>{t.status === 'done' ? 'Done' : t.due < today() ? `Overdue · ${fmtDate(t.due)}` : t.due === today() ? 'Today' : fmtDate(t.due)}</Badge> },
    { key: 'o', header: '', render: t => <Link className="btn sm" to={link(t)}>Open</Link> },
  ];
  return (<><PageHead title="My tasks" sub="Tasks are actions given to you. They are different from interventions (welfare gaps) and visits (actual household visits)." />
    <Tabs tabs={[{ id: 'open', label: 'Open', badge: <Badge tone="prim">{d.tasks.filter(t => t.status === 'open').length}</Badge> }, { id: 'done', label: 'Done' }]} value={tab} onChange={setTab} />
    <DataTable rows={rows} cols={cols} rowKey={t => t.id} search={t => t.title} initialSort={{ key: 'due', dir: 1 }} pageSize={10} onRow={t => go(link(t))} emptyTitle={tab === 'open' ? 'All caught up' : 'No completed tasks yet'} emptyText="New tasks appear when supervisors, departments or families need something from you."
      filters={<select aria-label="Filter by type" value={kind} onChange={e => setKind(e.target.value)}><option value="all">All types</option>{Object.entries(kindLabel).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>} mobileTitle={t => t.title} /></>);
}

export function Visits() {
  const { p, s, d } = useScoped(); const go = useNavigate(); const [st, setSt] = useState('all');
  const rows = d.visits.filter(v => st === 'all' || v.status === st);
  const cols: Col<Visit>[] = [
    { key: 'id', header: 'Visit', sort: v => v.date, exp: v => v.id, render: v => <div><b className="small">{v.id}</b><br /><span className="xs muted">{fmtDate(v.date)}</span></div> },
    { key: 'h', header: 'Household', sort: v => v.householdId, exp: v => v.householdId, render: v => <span className="small">{hhLabel(s, v.householdId)}</span> },
    { key: 'p', header: 'Purpose', render: v => <span className="small">{v.purpose}</span>, exp: v => v.purpose },
    { key: 'c', header: 'Cases covered', sort: v => v.interventionIds.length, exp: v => String(v.interventionIds.length), render: v => <Badge tone="prim">{v.interventionIds.length}</Badge> },
    { key: 's', header: 'Status', sort: v => v.status, exp: v => v.status, render: v => <Badge tone={v.status === 'planned' ? 'info' : v.status === 'draft' ? 'warn' : 'ok'}>{v.status === 'planned' ? 'Planned' : v.status === 'draft' ? 'Draft' : 'Submitted'}</Badge> },
    { key: 'b', header: 'By', render: v => <span className="small">{v.by}</span>, exp: v => v.by },
  ];
  return (<><PageHead title="Field visits" sub="A visit is an actual household visit. One visit can address several cases; each case gets its own finding, and no case is closed by a visit alone." actions={['aww', 'officer'].includes(p.role) ? <Link className="btn primary" to="/visits/new" data-tour="primary">Plan / record visit</Link> : undefined} />
    <DataTable rows={rows} cols={cols} rowKey={v => v.id} onRow={v => go(['planned', 'draft'].includes(v.status) && ['aww', 'officer'].includes(p.role) ? `/visits/new?id=${v.id}` : '/households/' + v.householdId)} search={v => `${v.id} ${v.purpose} ${hhLabel(s, v.householdId)}`} initialSort={{ key: 'id', dir: -1 }} exportName="visits" canExport={p.role === 'ls'}
      filters={<select aria-label="Filter by status" value={st} onChange={e => setSt(e.target.value)}><option value="all">All</option><option value="planned">Planned</option><option value="draft">Draft</option><option value="submitted">Submitted</option></select>} emptyTitle="No visits yet" emptyText="Plan your first visit to a household." /></>);
}

export function VisitForm() {
  const { p, s, d } = useScoped(); const [sp] = useSearchParams(); const go = useNavigate();
  const existing = s.visits.find(v => v.id === sp.get('id'));
  const [hh, setHh] = useState(existing?.householdId ?? sp.get('hh') ?? d.households[0]?.id ?? ''); const [date, setDate] = useState(existing ? existing.date.split('-').reverse().join('/') : '22/12/2026'); const [purpose, setPurpose] = useState(existing?.purpose ?? '');
  const [sel, setSel] = useState<string[]>(existing?.interventionIds ?? (sp.get('int') ? [sp.get('int')!] : [])); const [find, setFind] = useState<Record<string, string>>(existing?.findings ?? {}); const [obs, setObs] = useState(existing?.observations ?? ''); const [fu, setFu] = useState(existing?.followUp ?? '');
  const [tried, setTried] = useState(false); const [done, setDone] = useState<'draft' | 'submit' | null>(null);
  const ints = d.interventions.filter(i => i.householdId === hh && i.stage < 13 && i.flag !== 'not_eligible');
  useEffect(() => { setSel(x => x.filter(id => ints.some(i => i.id === id))); }, [hh]);
  const iso = dmyToIso(date);
  const errs = { date: !iso ? 'Enter the date as DD/MM/YYYY.' : '', hh: !hh ? 'Choose a household.' : '', purpose: purpose.trim().length < 5 ? 'Write the purpose in a few words (e.g. Document follow-up).' : '', sel: !sel.length ? 'Select at least one case this visit will address.' : '' };
  const findErr = (id: string) => (find[id]?.trim().length ?? 0) < 5 ? 'Record a finding for this case (at least 5 characters).' : '';
  const planned = iso && iso > today();
  const doSave = (submit: boolean) => {
    setTried(true);
    if (submit) { if (Object.values(errs).some(Boolean) || sel.some(id => findErr(id))) { toast('Please complete the highlighted fields before submitting.', true); return; } if (planned) { toast('This visit is dated in the future — save it as a draft / plan instead.', true); return; } }
    else if (errs.hh || errs.date) { toast('Choose a household and valid date first.', true); return; }
    const v: Visit = { id: existing?.id ?? '', householdId: hh, date: iso!, status: submit ? 'submitted' : planned ? 'planned' : 'draft', by: p.name, byRole: p.role, interventionIds: sel, findings: Object.fromEntries(sel.map(id => [id, find[id] ?? ''])), observations: obs, followUp: fu, purpose };
    saveVisit(p, v, submit); setDone(submit ? 'submit' : 'draft');
  };
  return (<><PageHead title={existing ? `Visit ${existing.id}` : 'Plan or record a visit'} sub="Pick a household, choose which cases this visit will address, and record a separate finding for each." />
    <div className="split"><div className="col gap-l">
      <Card title="1. Household & visit">
        <Field label="Household" required htmlFor="vh" error={tried ? errs.hh : ''}><select id="vh" value={hh} onChange={e => setHh(e.target.value)}><option value="">Choose…</option>{d.households.map(h => <option key={h.id} value={h.id}>{h.guardianName} household · {h.id}</option>)}</select></Field>
        <div className="grid g2"><TextField id="vd" label="Visit date" required value={date} onChange={setDate} placeholder="DD/MM/YYYY" hint="DD/MM/YYYY. A future date saves as a plan." error={tried ? errs.date : ''} /><TextField id="vp" label="Purpose" required value={purpose} onChange={setPurpose} placeholder="e.g. Document follow-up" error={tried ? errs.purpose : ''} /></div></Card>
      <Card title="2. Cases this visit will address" tip={<InfoTip title="Why choose cases?">A visit can cover several cases, but each case needs its own finding. Submitting never closes a case automatically.</InfoTip>}>
        {ints.length ? <div className="col">{ints.map(i => <div key={i.id}><label className={`chk ${sel.includes(i.id) ? 'on' : ''}`}><input type="checkbox" checked={sel.includes(i.id)} onChange={e => setSel(e.target.checked ? [...sel, i.id] : sel.filter(x => x !== i.id))} /><span><b>{i.title}</b><br /><span className="xs muted">{i.id} · {i.sector} · step {i.stage}/13</span></span></label>
          {sel.includes(i.id) && <div className="field mt-s" style={{ marginLeft: '1.8rem' }}><label htmlFor={'f' + i.id}>Finding for this case <span className="req">*</span></label><textarea id={'f' + i.id} value={find[i.id] ?? ''} onChange={e => setFind({ ...find, [i.id]: e.target.value })} placeholder="e.g. Documents seen; family will bring birth certificate on Friday" aria-invalid={tried && !!findErr(i.id)} />{tried && findErr(i.id) && <span className="err">{findErr(i.id)}</span>}</div>}</div>)}</div> : <Empty title="No open cases for this household">Choose a household with open cases, or record a general observation below.</Empty>}
        {tried && errs.sel && <p className="err mt-s">{errs.sel}</p>}</Card>
      <Card title="3. Observations & follow-up"><Field label="General observations" htmlFor="vo" hint="Optional. Only what you directly saw."><textarea id="vo" value={obs} onChange={e => setObs(e.target.value)} placeholder="e.g. Child active, house in good repair" /></Field><Field label="Follow-up required" htmlFor="vf" hint="Optional. Creates a follow-up task."><textarea id="vf" value={fu} onChange={e => setFu(e.target.value)} placeholder="e.g. Revisit in one week to collect certificate" /></Field></Card>
      <div className="row wrap"><button className="btn" onClick={() => doSave(false)}><Save size={16} />{planned ? 'Save plan' : 'Save as draft'}</button><button className="btn primary" onClick={() => doSave(true)}><Send size={16} />Submit for review</button></div></div>
      <aside><Card title="How things connect"><ul className="small col" style={{ paddingLeft: '1.1rem' }}><li><b>Intervention</b> — one welfare gap (e.g. ration card).</li><li><b>Task</b> — an action given to a person.</li><li><b>Visit</b> — what happens at the door. It adds a finding to each selected case’s timeline.</li></ul><p className="xs muted mt-s">Findings never change a case’s status by themselves; officers decide.</p></Card></aside></div>
    {done && <SuccessModal title={done === 'submit' ? 'Visit submitted' : 'Draft saved'} text={done === 'submit' ? `Findings were added to ${sel.length} case timeline(s). No case was closed automatically.` : 'You can finish it later from Visits.'} onClose={() => go('/visits')} />}</>);
}

const typeLabel: Record<string, string> = { assign: 'Assignment', deadline: 'Deadline', docs: 'Documents', returned: 'Returned', review: 'Review', update: 'Update', overdue: 'Overdue', escalation: 'Escalation' };
export function NotificationsPage() {
  const { p, s } = useScoped(); const ui = useUi(); const go = useNavigate(); const [f, setF] = useState('all'); const [tab, setTab] = useState('inbox');
  const all = noticesFor(s, p); const list = all.filter(n => f === 'all' ? true : f === 'unread' ? !n.readBy.includes(p.id) : n.type === f); const unread = all.filter(n => !n.readBy.includes(p.id));
  const sms = (t: string) => `Anganwadi Welfare: ${t.includes('Document') || t.includes('document') ? 'You have a new request' : 'You have a new update'}. Open the app or ask your Anganwadi worker. (No personal details in SMS)`;
  return (<><PageHead title="Notifications" sub="Only updates relevant to your role are shown." actions={<button className="btn" disabled={!unread.length} onClick={() => { markRead(p.id, unread.map(n => n.id)); toast('All marked as read.'); }}><Check size={16} />Mark all read</button>} />
    <Tabs tabs={[{ id: 'inbox', label: 'Inbox', badge: unread.length ? <Badge tone="crit">{unread.length}</Badge> : undefined }, { id: 'prefs', label: 'Preferences' }]} value={tab} onChange={setTab} />
    {tab === 'inbox' && <TabPanel id="inbox"><div className="row wrap mb" role="group" aria-label="Filter notifications">{['all', 'unread', ...Array.from(new Set(all.map(n => n.type)))].map(k => <button key={k} className={`btn sm ${f === k ? 'primary' : ''}`} aria-pressed={f === k} onClick={() => setF(k)}>{k === 'all' ? 'All' : k === 'unread' ? `Unread (${unread.length})` : typeLabel[k] ?? k}</button>)}</div>
      {list.length ? <div className="col">{list.map(n => { const un = !n.readBy.includes(p.id); return <div key={n.id} className="card hover" style={{ borderLeft: un ? '4px solid var(--primary)' : undefined }}><div className="row between wrap"><div className="row" style={{ alignItems: 'flex-start' }}><Bell size={18} color={un ? 'var(--primary)' : 'var(--text2)'} aria-hidden="true" /><div><b className={un ? '' : 'muted'}>{n.title}</b> {un && <Badge tone="prim">New</Badge>}<p className="small">{n.body}</p><span className="xs muted">{fmtDT(n.at)} · <Badge tone="outline">{typeLabel[n.type] ?? n.type}</Badge></span></div></div>
        <div className="row">{n.link && <button className="btn sm primary" onClick={() => { markRead(p.id, [n.id]); go(n.link!); }}>Open</button>}{un && <button className="btn sm" onClick={() => markRead(p.id, [n.id])}>Mark read</button>}</div></div></div>; })}</div> : <Empty title="No notifications" >You are all caught up.</Empty>}</TabPanel>}
    {tab === 'prefs' && <TabPanel id="prefs"><div className="grid g2"><Card title="How should we notify you? (simulated)">{([['inapp', 'In-app notifications', 'Shown here and in the bell icon.'], ['sms', 'SMS', 'Short text with no personal details.'], ['push', 'Push notifications', 'Phone alerts when the app is installed.']] as const).map(([k, l, h]) => <label key={k} className={`chk mb ${ui.notifPrefs[k] ? 'on' : ''}`}><input type="checkbox" checked={ui.notifPrefs[k]} onChange={e => { setUi({ notifPrefs: { ...ui.notifPrefs, [k]: e.target.checked } }); toast('Preference saved.'); }} /><span><b>{l}</b><br /><span className="hint">{h}</span></span></label>)}</Card>
      <Card title="SMS preview" tip={<InfoTip title="Privacy">SMS never includes names, case details or documents.</InfoTip>}><div className="callout"><MessageSquare size={18} /><div>{all[0] ? sms(all[0].title) : 'No messages.'}</div></div><p className="xs muted mt-s">Simulated — no SMS service is connected.</p></Card></div></TabPanel>}</>);
}
export const _c = [Callout, IntTable, useMemo, Radios];
