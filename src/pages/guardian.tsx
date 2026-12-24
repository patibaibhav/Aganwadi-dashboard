import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowDown, ArrowUp, CalendarCheck, Gift, HeartHandshake, Minus } from 'lucide-react';
import { useScoped } from '../access';
import { Badge, Callout, Card, DocBadge, Empty, PageHead, Reveal, Stat } from '../ui';
import { STAGES, flagPlain, schemeById } from '../data/ref';
import { fmtDate, today, ageText } from '../util';
import { lastMeasure } from '../parts';
import { useT } from '../nav';
import { HelpModal } from './interventions';
import { Scene } from './Login';
import { isClosed } from '../store';
import type { Intervention } from '../types';

const needOf = (i: Intervention): string => {
  if (isClosed(i)) return '';
  if (i.stage === 7 && i.documents.some(d => d.status === 'missing')) return `Give us: ${i.documents.filter(d => d.status === 'missing').map(d => d.name).join(', ')}`;
  if (i.flag === 'clarification') return 'Tell us a little more information';
  if (i.stage === 11 && i.receipt?.status === 'pending') return 'Tell us if you received it';
  return '';
};

export function GuardianHome() {
  const { p, s, d } = useScoped(); const go = useNavigate(); const t = useT(); const [help, setHelp] = useState(false);
  const hh = d.households[0]; const ints = d.interventions; const actions = ints.filter(i => needOf(i)); const visits = s.visits.filter(v => v.householdId === hh.id && v.status === 'planned');
  const done = ints.filter(i => i.stage >= 13);
  return (<>
    <div className="hero-img mb" style={{ minHeight: '10rem', position: 'relative', background: 'linear-gradient(120deg,#12403F 0%,#0C2B2C 55%,#0A1F22 100%)', color: '#fff' }}>
      <div style={{ position: 'absolute', inset: 0, opacity: .5 }}><Scene /></div>
      <div style={{ position: 'relative', padding: '1.5rem' }}><p style={{ opacity: .85 }} className="small">{t('Welcome')}</p><h1 style={{ color: '#fff' }}>{p.name}</h1><p style={{ maxWidth: '34rem', marginTop: '.3rem' }}>Here is how your children and family are doing, and what happens next. Nothing here needs a computer — just read and tap.</p></div></div>
    <Card className={`mb ${actions.length ? 'warn' : 'ok'}`} title={<><AlertTriangle size={18} /> {t('Actions needed from you')}</>}>
      {actions.length ? <ul className="col" style={{ listStyle: 'none', padding: 0, margin: 0 }}>{actions.map(i => <li key={i.id} className="row between wrap"><span><b>{i.title}</b><br /><span className="small">{needOf(i)}</span></span><Link className="btn primary" to={'/interventions/' + i.id}>Open</Link></li>)}</ul> : <p className="small">Nothing for you to do right now. Thank you!</p>}</Card>
    <h2 className="mb">{t('My family')}: children at the Anganwadi</h2>
    <div className="grid g2 mb">{d.children.map(c => { const m = c.measurements; const last = lastMeasure(c); const prev = m[m.length - 2]; const diff = prev ? +(last.weightKg - prev.weightKg).toFixed(1) : 0;
      return <Card key={c.id} className="hover" onClick={() => go('/children/' + c.id)}><div className="row between"><h2>{c.name}</h2>{c.flag ? <Badge tone="warn">Check-up planned</Badge> : <Badge tone="ok">Growing well</Badge>}</div><p className="small muted">{ageText(c.dob)}</p>
        <div className="row mt-s"><span className="stat"><span className="l">Weight now</span><span className="n">{last.weightKg} kg</span></span><span className="row small" style={{ marginLeft: 'auto' }}>{diff > 0 ? <ArrowUp size={16} color="var(--ok)" /> : diff < 0 ? <ArrowDown size={16} color="var(--warn)" /> : <Minus size={16} />}{prev ? `${diff > 0 ? '+' : ''}${diff} kg since ${fmtDate(prev.date)}` : 'First measurement'}</span></div>
        <p className="small muted mt-s">Attendance last month: {c.attendance[c.attendance.length - 1].pct}%</p></Card>; })}</div>
    <div className="grid g2">
      <Reveal><Card title={<><CalendarCheck size={18} /> Coming up</>}>{visits.length ? visits.map(v => <p key={v.id} className="small"><b>{fmtDate(v.date)}:</b> Anganwadi worker visit — {v.purpose}</p>) : <p className="small muted">No visit planned yet.</p>}{d.children.filter(c => c.flag).map(c => <p key={c.id} className="small mt-s"><b>Soon:</b> A health check for {c.name} will be arranged. We will tell you the date.</p>)}</Card></Reveal>
      <Reveal><Card title={<><Gift size={18} /> Benefits & applications</>} right={<Link to="/benefits" className="small">See all</Link>}><div className="grid g2"><Stat n={done.length} label="Received & checked" tone="ok" /><Stat n={ints.length - done.length} label="In progress" /></div><ul className="small mt-s" style={{ paddingLeft: '1.1rem' }}>{ints.filter(i => !isClosed(i)).slice(0, 4).map(i => <li key={i.id}><Link to={'/interventions/' + i.id}>{i.title}</Link> — {i.flag ? flagPlain[i.flag] : STAGES.find(x => x.n === i.stage)?.plain}</li>)}</ul></Card></Reveal></div>
    <Card className="mt tint" title={<><HeartHandshake size={18} /> {t('Request help')}</>}><p className="small mb">Need to correct a detail, send a document, or tell us about a problem? Your Anganwadi worker will be told.</p><div className="row wrap"><button className="btn primary lg" onClick={() => setHelp(true)}>{t('Request help')}</button><Link className="btn lg" to="/help">Learn how this works</Link></div></Card>
    {help && <HelpModal onClose={() => setHelp(false)} p={p} />}
  </>);
}

export function Benefits() {
  const { p, s, d } = useScoped(); const [help, setHelp] = useState(false); const hh = d.households[0]; const ints = d.interventions;
  const received = ints.filter(i => i.stage >= 13); const prog = ints.filter(i => !isClosed(i)); const missing = ints.flatMap(i => i.documents.filter(x => x.status === 'missing' || x.status === 'expired').map(x => ({ i, x })));
  return (<><PageHead title="Benefits" sub="What your family has received, what is on the way, and which documents we still need." actions={<button className="btn" onClick={() => setHelp(true)}>Request assistance</button>} />
    <div className="col gap-l">
      <Card title="Benefits received" className="ok">{received.length ? received.map(i => <div key={i.id} className="row between wrap" style={{ padding: '.5rem 0', borderBottom: '1px solid var(--border)' }}><span><b>{i.title}</b><br /><span className="small muted">For {i.beneficiary} · completed {fmtDate(i.timeline[i.timeline.length - 1]?.at)}</span></span><Badge tone="ok">Received & checked</Badge></div>) : <Empty title="Nothing completed yet" />}</Card>
      <Card title="On the way">{prog.map(i => <div key={i.id} className="row between wrap" style={{ padding: '.5rem 0', borderBottom: '1px solid var(--border)' }}><span><Link to={'/interventions/' + i.id}><b>{i.title}</b></Link><br /><span className="small muted">{i.flag ? flagPlain[i.flag] : STAGES.find(x => x.n === i.stage)?.plain}. {needOf(i) && <b>{needOf(i)}.</b>}</span></span>{i.receipt?.status === 'disputed' ? <Badge tone="warn">You reported a problem</Badge> : i.stage === 11 ? <Link className="btn sm primary" to={'/interventions/' + i.id}>Confirm receipt</Link> : <Badge tone="prim">Step {i.stage} of 13</Badge>}</div>)}{!prog.length && <p className="muted small">Nothing in progress.</p>}</Card>
      <Card title="Documents we still need">{missing.length ? missing.map(({ i, x }) => <div key={i.id + x.id} className="row between wrap" style={{ padding: '.4rem 0', borderBottom: '1px solid var(--border)' }}><span className="small"><b>{x.name}</b><br /><span className="muted xs">For: {i.title}</span></span><span className="row"><DocBadge s={x.status} /><Link className="btn sm" to={'/interventions/' + i.id}>Upload</Link></span></div>) : <p className="muted small">No documents are missing.</p>}
        <h3 className="mt">Documents on file (masked)</h3>{hh.docs.map(x => <div key={x.name} className="row between small" style={{ padding: '.3rem 0' }}><span>{x.name}</span><span className="row">{x.ref && <span className="muted xs">{x.ref}</span>}<DocBadge s={x.status} /></span></div>)}</Card>
      <Callout><b>Good to know:</b> a benefit is marked complete only after <b>you</b> or an independent officer confirms you received it. Eligibility shown here is a first check — the department makes the official decision. Schemes: {Array.from(new Set(ints.map(i => schemeById(i.schemeId)?.name))).filter(Boolean).join('; ')}.</Callout></div>
    {help && <HelpModal onClose={() => setHelp(false)} p={p} />}{s.v < 0 && null}{today() < '' && null}</>);
}
