import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Pencil, Plus, Ruler } from 'lucide-react';
import { useScoped, canSeeClinical, canSeeInternal } from '../access';
import { Badge, Callout, Card, Col, DataTable, Empty, Field, InfoTip, KV, Modal, PageHead, Source, SuccessModal, Tabs, TabPanel, TextField, Trend, PAL, PageSkeleton, useLoading, Progress } from '../ui';
import { centreName } from '../data/ref';
import { ageMonths, ageText, daysBetween, dmyToIso, expectedHeight, expectedWeight, fmtDate, today } from '../util';
import { recordMeasurement, setMilestone, submitCorrection } from '../store';
import { IntTable, lastMeasure } from '../parts';
import type { Child } from '../types';

const lvlLabel = { independent: 'Performs independently', assisted: 'Performs with assistance', not_assessed: 'Not yet assessed' } as const;
const lvlTone = { independent: 'ok', assisted: 'info', not_assessed: 'neutral' } as const;

export function ChildrenList() {
  const { p, d } = useScoped(); const go = useNavigate(); const [sp] = useSearchParams(); const loading = useLoading(250);
  const [flagOnly, setFlag] = useState(sp.get('flag') === '1'); const [centre, setCentre] = useState('all'); const [due, setDue] = useState(sp.get('due') === '1');
  if (loading) return <PageSkeleton />;
  let rows = d.children; if (flagOnly) rows = rows.filter(c => c.flag); if (centre !== 'all') rows = rows.filter(c => c.centreId === centre); if (due) rows = rows.filter(c => daysBetween(lastMeasure(c)?.date ?? '2000-01-01', today()) > 30);
  if (p.role === 'guardian') {
    return (<><PageHead title="My children" sub="Children from your family enrolled at the Anganwadi Centre." />
      <div className="grid g2">{rows.map(c => <Card key={c.id} onClick={() => go('/children/' + c.id)} className="hover"><div className="row between"><h2>{c.name}</h2>{c.flag ? <Badge tone="warn" icon={<AlertTriangle size={12} />}>Check-up planned</Badge> : <Badge tone="ok">Growing well</Badge>}</div><p className="muted small">{ageText(c.dob)} · {c.gender} · {centreName(c.centreId)}</p><p className="small mt-s">Last measured {fmtDate(lastMeasure(c)?.date)} · {lastMeasure(c)?.weightKg} kg · {lastMeasure(c)?.heightCm} cm</p></Card>)}</div></>);
  }
  const centreIds = Array.from(new Set(d.children.map(c => c.centreId)));
  const cols: Col<Child>[] = [
    { key: 'n', header: 'Child', sort: c => c.name, exp: c => c.name, render: c => <div><b>{c.name}</b><br /><span className="xs muted">{c.id}</span></div> },
    { key: 'a', header: 'Age', sort: c => -ageMonths(c.dob), exp: c => ageText(c.dob), render: c => ageText(c.dob) },
    { key: 'g', header: 'Gender', sort: c => c.gender, exp: c => c.gender, render: c => c.gender },
    { key: 'c', header: 'Centre', sort: c => c.centreId, exp: c => centreName(c.centreId), render: c => <span className="small">{centreName(c.centreId)}</span> },
    { key: 'm', header: 'Last measured', sort: c => lastMeasure(c)?.date ?? '', exp: c => lastMeasure(c)?.date ?? '', render: c => { const m = lastMeasure(c); const dd = m ? daysBetween(m.date, today()) : 999; return <span className="small">{fmtDate(m?.date)}<br />{dd > 30 && <Badge tone={dd > 75 ? 'crit' : 'warn'}>{dd} days ago</Badge>}</span>; } },
    { key: 'f', header: 'Follow-up', sort: c => (c.flag ? 0 : 1), exp: c => c.flag?.reason ?? '', tip: 'A simple screening rule flagged this child. It is not a diagnosis; a person must check.', render: c => c.flag ? <Badge tone="warn" icon={<AlertTriangle size={12} />}>Needs follow-up</Badge> : <Badge tone="ok">None pending</Badge> },
    { key: 'v', header: 'Data', sort: c => (c.verified ? 1 : 0), exp: c => (c.verified ? 'verified' : 'unverified'), render: c => c.verified ? <Badge tone="ok">Verified</Badge> : <Badge tone="warn">Unverified</Badge> },
  ];
  return (
    <>
      <PageHead title="Children" sub={`${rows.length} of ${d.children.length} enrolled children in your scope. Imported records come from a mock import — no live system is connected.`} actions={p.role === 'aww' ? <Link className="btn primary" to="/tasks"><Plus size={16} />Today’s tasks</Link> : undefined} />
      <DataTable rows={rows} cols={cols} rowKey={c => c.id} onRow={c => go('/children/' + c.id)} search={c => `${c.name} ${c.id} ${centreName(c.centreId)}`} exportName="children" canExport={p.role !== 'aww'}
        filters={<>
          <label className="row small"><input type="checkbox" checked={flagOnly} onChange={e => setFlag(e.target.checked)} />Needs follow-up</label>
          <label className="row small"><input type="checkbox" checked={due} onChange={e => setDue(e.target.checked)} />Measurement due</label>
          {centreIds.length > 1 && <select aria-label="Filter by centre" value={centre} onChange={e => setCentre(e.target.value)}><option value="all">All centres</option>{centreIds.map(id => <option key={id} value={id}>{centreName(id)}</option>)}</select>}</>}
        mobileTitle={c => <span>{c.name} <span className="muted xs">· {ageText(c.dob)}</span></span>} />
    </>
  );
}

function MeasureModal({ c, onClose }: { c: Child; onClose: () => void }) {
  const { p } = useScoped(); const [date, setDate] = useState('22/12/2026'); const [w, setW] = useState(''); const [h, setH] = useState(''); const [m, setM] = useState(''); const [done, setDone] = useState(false); const [tried, setTried] = useState(false);
  const iso = dmyToIso(date); const wn = Number(w), hn = Number(h);
  const err = { date: !iso ? 'Enter the date as DD/MM/YYYY, for example 22/12/2026.' : iso > today() ? 'The date cannot be in the future.' : '', w: !w || isNaN(wn) || wn < 2 || wn > 30 ? 'Enter weight in kilograms between 2 and 30, e.g. 11.2.' : '', h: !h || isNaN(hn) || hn < 40 || hn > 130 ? 'Enter height in centimetres between 40 and 130, e.g. 92.5.' : '' };
  const bad = Object.values(err).some(Boolean);
  if (done) return <SuccessModal title="Measurement saved" text="The new measurement is stored as a local observation. Earlier measurements are kept unchanged." onClose={onClose} />;
  return (
    <Modal title={`Record measurement — ${c.name}`} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={() => { setTried(true); if (bad) return; recordMeasurement(p, c.id, { date: iso!, heightCm: hn, weightKg: wn, muacCm: m ? Number(m) : undefined }); setDone(true); }}>Save measurement</button></>}>
      <Callout>This is saved as a <b>locally collected</b> observation. Imported values are never overwritten — corrections are recorded separately.</Callout>
      <div className="mt" />
      <TextField id="md" label="Date measured" required value={date} onChange={setDate} placeholder="DD/MM/YYYY" hint="DD/MM/YYYY" error={tried ? err.date : ''} />
      <div className="grid g2"><TextField id="mw" label="Weight (kg)" required value={w} onChange={setW} inputMode="numeric" placeholder="e.g. 11.2" hint="Kilograms, one decimal" error={tried ? err.w : ''} /><TextField id="mh" label="Height / length (cm)" required value={h} onChange={setH} inputMode="numeric" placeholder="e.g. 92.5" hint="Centimetres" error={tried ? err.h : ''} /></div>
      <TextField id="mm" label="Mid-upper arm circumference — MUAC (cm)" value={m} onChange={setM} placeholder="e.g. 13.5" hint="Optional" inputMode="numeric" />
    </Modal>
  );
}
function CorrectionModal({ c, onClose }: { c: Child; onClose: () => void }) {
  const { p } = useScoped(); const [field, setField] = useState('Date of birth'); const [nv, setNv] = useState(''); const [why, setWhy] = useState(''); const [tried, setTried] = useState(false); const [done, setDone] = useState(false);
  const old = field === 'Date of birth' ? c.dob.split('-').reverse().join('/') : field === 'Gender' ? c.gender : c.name;
  const e1 = !nv.trim() ? 'Enter the corrected value.' : field === 'Date of birth' && !dmyToIso(nv) ? 'Enter the date as DD/MM/YYYY.' : ''; const e2 = why.trim().length < 5 ? 'Please give a short reason (at least 5 characters).' : '';
  if (done) return <SuccessModal title="Correction request sent" text="The imported record is not changed. A district data officer will review your request." onClose={onClose} />;
  return (
    <Modal title="Submit correction for imported data" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={() => { setTried(true); if (e1 || e2) return; submitCorrection(p, c.id, field, old, nv, why); setDone(true); }}>Submit correction</button></>}>
      <Callout tone="warn">You cannot silently change imported data. This sends a request; the original value stays visible until it is reviewed.</Callout><div className="mt" />
      <Field label="Field to correct" required htmlFor="cf"><select id="cf" value={field} onChange={e => setField(e.target.value)}><option>Date of birth</option><option>Gender</option><option>Name</option></select></Field>
      <p className="small muted mb">Current imported value: <b>{old}</b></p>
      <TextField id="cn" label="Correct value" required value={nv} onChange={setNv} placeholder={field === 'Date of birth' ? 'DD/MM/YYYY' : 'Enter correct value'} error={tried ? e1 : ''} />
      <TextField id="cw" label="Reason / evidence seen" required value={why} onChange={setWhy} placeholder="e.g. Birth record shown by guardian" error={tried ? e2 : ''} />
    </Modal>
  );
}

export function ChildProfile() {
  const { id } = useParams(); const { p, s, d } = useScoped(); const [tab, setTab] = useState('overview'); const [modal, setModal] = useState<'measure' | 'correct' | null>(null); const loading = useLoading(250);
  const c = d.children.find(x => x.id === id);
  if (loading) return <PageSkeleton />;
  if (!c) return <Empty title="Record not available">This child is not in your permitted scope.</Empty>;
  const hh = s.households.find(h => h.id === c.householdId)!; const guardian = p.role === 'guardian';
  const ints = s.interventions.filter(i => i.householdId === c.householdId && (d.interventions.some(x => x.id === i.id)));
  const m = c.measurements; const last = lastMeasure(c); const mon = ageMonths(c.dob);
  const tabs = [{ id: 'overview', label: 'Overview' }, { id: 'growth', label: 'Growth & Nutrition' }, { id: 'attendance', label: 'Attendance & Services' }, { id: 'learning', label: 'Learning & Development' }, { id: 'health', label: 'Health & Referrals' }, ...(guardian ? [] : [{ id: 'household', label: 'Household' }, { id: 'ints', label: 'Interventions', badge: <Badge tone="prim">{ints.length}</Badge> }, { id: 'history', label: 'History' }])];
  const series = m.map(x => ({ name: fmtDate(x.date).slice(0, 6), Weight: x.weightKg, 'Expected (reference)': +expectedWeight(Math.floor(daysBetween(c.dob, x.date) / 30.4)).toFixed(1) }));
  const hseries = m.map(x => ({ name: fmtDate(x.date).slice(0, 6), Height: x.heightCm, 'Expected (reference)': +expectedHeight(Math.floor(daysBetween(c.dob, x.date) / 30.4)).toFixed(1) }));
  const corrections = s.corrections.filter(x => x.childId === c.id);
  const history = [
    { at: c.enrolDate, t: 'Enrolled at ' + centreName(c.centreId), k: 'Imported' },
    { at: c.importedOn, t: `Imported record from ${c.importBatch} (mock import)`, k: 'Imported' },
    ...m.map(x => ({ at: x.date, t: `Measurement: ${x.weightKg} kg, ${x.heightCm} cm (${x.source === 'local' ? 'local' : 'mock import'})`, k: x.source === 'local' ? 'Local' : 'Imported' })),
    ...corrections.map(x => ({ at: x.at, t: `Correction request (${x.status}): ${x.field} ${x.oldValue} → ${x.newValue}`, k: 'Correction' })),
    ...(c.flag ? [{ at: c.flag.since, t: 'Flagged for follow-up: ' + c.flag.reason, k: 'Flag' }] : []),
    ...ints.map(i => ({ at: i.createdAt, t: `Case ${i.id} created: ${i.title}`, k: 'Intervention' })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <>
      <div className="card profile-card" style={{ marginBottom: '1rem' }}>
        <div className="row between wrap">
          <div className="row" style={{ gap: '1rem' }}><span className="avatar" style={{ width: '3.4rem', height: '3.4rem', fontSize: '1.2rem' }}>{c.name[0]}</span>
            <div><h1>{c.name}</h1><p className="muted small">{ageText(c.dob)} · born {fmtDate(c.dob)} · {c.gender} · {c.id}</p>
              <div className="tag-row mt-s"><Badge tone={c.enrolled ? 'ok' : 'neutral'}>{c.enrolled ? 'Enrolled' : 'Not enrolled'}</Badge><Badge tone="outline">{centreName(c.centreId)}</Badge>{c.flag ? <Badge tone="warn" icon={<AlertTriangle size={12} />}>Follow-up needed</Badge> : <Badge tone="ok">No pending follow-up</Badge>}{!guardian && (c.verified ? <Badge tone="ok">Record verified</Badge> : <Badge tone="warn">Verification required</Badge>)}</div></div></div>
          <div className="row wrap">{p.role === 'aww' && <><button className="btn primary" onClick={() => setModal('measure')} data-tour="primary"><Ruler size={16} />Record measurement</button><button className="btn" onClick={() => setModal('correct')}><Pencil size={16} />Submit correction</button></>}{p.role === 'ls' && <Link className="btn" to="/fieldchecks">Field check</Link>}</div>
        </div>
        <div className="grid g4 mt">
          <KV rows={[['Guardian', hh.guardianName], ['Phone', hh.guardianPhone]]} /><KV rows={[['Last weight', last ? `${last.weightKg} kg` : '—'], ['Last height', last ? `${last.heightCm} cm` : '—']]} />
          <KV rows={[['Last updated', <>{fmtDate(c.lastUpdated)} <InfoTip title="When was this updated?" source={last?.source === 'local' ? 'Local measurement by Anganwadi worker' : 'Mock Poshan Tracker import ' + c.importBatch} updated={fmtDate(c.lastUpdated)}>Shows the latest measurement date for this child.</InfoTip></>], ['Household', guardian ? hh.id : <Link to={'/households/' + hh.id}>{hh.id}</Link>]]} />
          <div><span className="muted small bold">Pending follow-ups</span><ul style={{ margin: '.2rem 0 0', paddingLeft: '1.1rem' }} className="small">{c.flag ? <li>{c.flag.reason}</li> : null}{ints.filter(i => i.childId === c.id && i.stage < 13 && i.flag !== 'not_eligible').map(i => <li key={i.id}>{i.title}</li>)}{!c.flag && !ints.some(i => i.childId === c.id && i.stage < 13) && <li className="muted">None</li>}</ul></div>
        </div>
      </div>
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'overview' && <TabPanel id="overview"><div className="split"><div className="col gap-l">
        {c.flag && <Callout tone="warn"><b>Why was this child flagged? </b><InfoTip title="Why flagged?">A simple screening rule compares the latest measurement with a reference range for age, or checks missed measurements and attendance. It does not diagnose anything.</InfoTip><br />{c.flag.reason}. Flagged on {fmtDate(c.flag.since)}.{!guardian && ' Next step: remeasure and, if still low, create a household assessment and referral.'}</Callout>}
        <Card title="Growth at a glance"><div className="grid g3"><KV rows={[['Weight', last ? `${last.weightKg} kg` : '—']]} /><KV rows={[['Expected (ref.)', `${expectedWeight(mon).toFixed(1)} kg`]]} /><KV rows={[['Measured', fmtDate(last?.date)]]} /></div><p className="xs muted mt-s">Reference ranges are illustrative for this prototype. Growth numbers support — not replace — a health worker’s judgement.</p></Card>
        {!guardian && <Card title="Data provenance" tip={<InfoTip title="Where does this data come from?">Each field shows how it reached this record. Nothing here implies a live integration with Poshan Tracker.</InfoTip>}>
          <div className="tw"><table><thead><tr><th>Field</th><th>Source</th><th>Status</th></tr></thead><tbody>
            <tr><td>Name, date of birth, gender, enrolment</td><td><Source kind="documented" /><br /><span className="xs muted">{c.importBatch} · imported {fmtDate(c.importedOn)}</span></td><td>{c.verified ? <Badge tone="ok">Verified</Badge> : <Badge tone="warn">Unverified</Badge>}</td></tr>
            <tr><td>Height and weight (imported)</td><td><Source kind="documented" /></td><td><Badge tone="info">Imported</Badge></td></tr>
            <tr><td>Attendance, take-home ration days, hot meal days</td><td><Source kind="unconfirmed" /></td><td><Badge tone="warn">Availability unconfirmed</Badge></td></tr>
            <tr><td>Latest measurements by AWW, milestones</td><td><Source kind="local" /></td><td><Badge tone="warn">Verification required</Badge></td></tr>
            <tr><td>Immunisation record</td><td><Source kind="dept" /><br /><span className="xs muted">Health department (illustrative)</span></td><td><Badge tone="warn">Verification required</Badge></td></tr>
          </tbody></table></div></Card>}
      </div><div className="col gap-l"><Card title="Guardian & household"><KV rows={[['Guardian', hh.guardianName], ['Address', hh.address], ['Members', hh.members.length + ' people']]} />{!guardian && <Link className="btn sm mt-s" to={'/households/' + hh.id}>Open household profile</Link>}</Card>
        {!guardian && <Card title="Open cases for this family">{ints.length ? <ul className="col" style={{ listStyle: 'none', padding: 0, margin: 0 }}>{ints.slice(0, 5).map(i => <li key={i.id}><Link to={'/interventions/' + i.id} className="small bold">{i.title}</Link><br /><span className="xs muted">{i.id} · stage {i.stage}/13</span></li>)}</ul> : <p className="muted small">No cases yet.</p>}</Card>}
        {guardian && <Card title="What happens next"><p className="small">{c.flag ? 'The Anganwadi worker will measure again and, if needed, arrange a check-up with a health worker.' : 'Keep attending the Anganwadi centre. The next measurement will be done at the monthly growth day.'}</p></Card>}</div></div></TabPanel>}
      {tab === 'growth' && <TabPanel id="growth"><div className="grid g2"><Trend title="Weight over time (kg)" data={series} lines={[{ key: 'Weight', color: '#14B8A6' }, { key: 'Expected (reference)', color: PAL.amber, dash: true }]} yLabel="kg" source="Imported + local measurements" /><Trend title="Height over time (cm)" data={hseries} lines={[{ key: 'Height', color: '#4C8DF6' }, { key: 'Expected (reference)', color: PAL.amber, dash: true }]} yLabel="cm" source="Imported + local measurements" /></div>
        <Card title="Measurement history" className="mt" right={p.role === 'aww' ? <button className="btn sm primary" onClick={() => setModal('measure')}><Plus size={14} />Add</button> : undefined}>
          <div className="tw"><table><thead><tr><th>Date</th><th>Weight</th><th>Height</th><th>MUAC</th><th>Source</th></tr></thead><tbody>{[...m].reverse().map((x, i) => <tr key={i}><td>{fmtDate(x.date)}</td><td>{x.weightKg} kg</td><td>{x.heightCm} cm</td><td>{x.muacCm ?? '—'}</td><td>{x.source === 'local' ? <Source kind="local" /> : <Source kind="mock" />}</td></tr>)}</tbody></table></div>
          <p className="xs muted mt-s">Previous measurements are preserved. Corrections are listed separately below.</p></Card>
        {corrections.length > 0 && !guardian && <Card title="Correction requests" className="mt"><div className="tw"><table><thead><tr><th>Field</th><th>Old → New</th><th>Reason</th><th>Status</th></tr></thead><tbody>{corrections.map(x => <tr key={x.id}><td>{x.field}</td><td>{x.oldValue} → {x.newValue}</td><td>{x.reason}</td><td><Badge tone={x.status === 'pending' ? 'warn' : x.status === 'accepted' ? 'ok' : 'crit'}>{x.status}</Badge></td></tr>)}</tbody></table></div></Card>}</TabPanel>}
      {tab === 'attendance' && <TabPanel id="attendance"><div className="grid g2"><Trend title="Attendance by month (%)" data={c.attendance.map(a => ({ name: a.month, Attendance: a.pct }))} lines={[{ key: 'Attendance', color: '#14B8A6' }]} unit="%" yLabel="% days present" source="Anganwadi attendance register (field availability unconfirmed in import)" />
        <Card title="Services received this month"><div className="col"><div><div className="row between small"><span>Take-home ration (THR) days</span><b>{c.thrDays}/30</b></div><Progress v={c.thrDays / 30 * 100} /></div><div><div className="row between small"><span>Hot cooked meal (HCM) days</span><b>{c.hcmDays}/26</b></div><Progress v={c.hcmDays / 26 * 100} /></div></div><p className="xs muted mt-s"><Source kind="unconfirmed" /></p></Card></div></TabPanel>}
      {tab === 'learning' && <TabPanel id="learning"><Card title="Learning & developmental milestones" tip={<InfoTip title="About milestones">Observed locally by the Anganwadi worker. These are observations, not a diagnosis.</InfoTip>}><div className="tw"><table><thead><tr><th>Area</th><th>Milestone</th><th>Observation</th>{p.role === 'aww' && <th>Update</th>}</tr></thead><tbody>{c.milestones.map(x => <tr key={x.domain}><td>{x.domain}</td><td>{x.label}</td><td><Badge tone={lvlTone[x.level]}>{lvlLabel[x.level]}</Badge></td>{p.role === 'aww' && <td><select aria-label={`Update ${x.domain}`} value={x.level} onChange={e => setMilestone(p, c.id, x.domain, e.target.value as 'assisted')}><option value="independent">Performs independently</option><option value="assisted">Performs with assistance</option><option value="not_assessed">Not yet assessed</option></select></td>}</tr>)}</tbody></table></div><p className="xs muted mt-s"><Source kind="local" /> Not all children reach each milestone at the same age.</p></Card></TabPanel>}
      {tab === 'health' && <TabPanel id="health"><div className="grid g2"><Card title="Immunisation"><ul className="col" style={{ listStyle: 'none', padding: 0, margin: 0 }}>{c.immunisation.map(v => <li key={v.vaccine} className="row between"><span>{v.vaccine}</span><Badge tone={v.status === 'done' ? 'ok' : v.status === 'overdue' ? 'crit' : 'info'}>{v.status === 'done' ? `Done ${fmtDate(v.date)}` : v.status === 'overdue' ? 'Overdue' : 'Due later'}</Badge></li>)}</ul><p className="xs muted mt-s"><Source kind="dept" /></p></Card>
        <Card title="Referrals & health follow-up">{ints.filter(i => i.sector === 'Health' || i.sector === 'Nutrition').map(i => <div key={i.id} className="mt-s"><Link to={'/interventions/' + i.id} className="bold small">{i.title}</Link><br /><span className="xs muted">{i.id} · Stage {i.stage}/13</span>{canSeeClinical(p, i.dept) && i.clinicalNote && <p className="xs mt-s"><Badge tone="info">Clinical (restricted)</Badge> {i.clinicalNote}</p>}</div>)}{!ints.some(i => i.sector === 'Health' || i.sector === 'Nutrition') && <p className="muted small">No health referrals for this child.</p>}<p className="xs muted mt-s">Growth flags are screening aids and are never presented as a diagnosis.</p></Card></div></TabPanel>}
      {tab === 'household' && <TabPanel id="household"><Card title={`${hh.guardianName} household`}><KV rows={[['Address', hh.address], ['Guardian phone', hh.guardianPhone], ['Members', hh.members.map(x => `${x.name} (${x.relation})`).join(', ')]]} /><Link className="btn sm mt" to={'/households/' + hh.id}>Open full household profile</Link></Card></TabPanel>}
      {tab === 'ints' && <TabPanel id="ints"><IntTable items={ints} p={p} pageSize={6} /></TabPanel>}
      {tab === 'history' && canSeeInternal(p) && <TabPanel id="history"><Card title="Record history"><ol className="tl">{history.map((h, i) => <li key={i} className="system"><span className="muted xs">{fmtDate(h.at)} · <Badge tone="outline">{h.k}</Badge></span><div className="small">{h.t}</div></li>)}</ol></Card></TabPanel>}
      {modal === 'measure' && <MeasureModal c={c} onClose={() => setModal(null)} />}{modal === 'correct' && <CorrectionModal c={c} onClose={() => setModal(null)} />}
    </>
  );
}
