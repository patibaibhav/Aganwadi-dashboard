import { useState } from 'react';
import type { ReactNode } from 'react';
import { Callout, DocBadge, EligBadge, Field, InfoTip, Modal, Radios, SuccessModal, TextField, Badge, PriorityBadge } from '../ui';
import { useScoped } from '../access';
import { cdpoDecide, confirmReceipt, escalate, lsReview, nodalAssign, officerDeliver, officerEligibility, officerSanction, respondClarification, setFlag, uploadDoc, verifyDoc } from '../store';
import { deptName, deptList, officersOf, schemeById, STAGES } from '../data/ref';
import type { DeptId, Intervention } from '../types';
import { fmtDate } from '../util';

export function ActionModal({ title, label, children, onSubmit, onClose, success, danger, wide }: { title: string; label: string; children: (tried: boolean) => ReactNode; onSubmit: () => boolean; onClose: () => void; success: { title: string; text: string }; danger?: boolean; wide?: boolean }) {
  const [tried, setTried] = useState(false); const [done, setDone] = useState(false);
  if (done) return <SuccessModal title={success.title} text={success.text} onClose={onClose} />;
  return <Modal title={title} wide={wide} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className={`btn ${danger ? 'danger' : 'primary'}`} onClick={() => { setTried(true); if (onSubmit()) setDone(true); }}>{label}</button></>}>{children(tried)}</Modal>;
}
const minText = (v: string, n = 5) => (v.trim().length < n ? `Please write at least ${n} characters.` : '');
const NoteField = ({ id, label = 'Note', value, onChange, error, required = true, placeholder }: { id: string; label?: string; value: string; onChange: (v: string) => void; error?: string; required?: boolean; placeholder?: string }) => (
  <Field label={label} htmlFor={id} required={required} error={error}><textarea id={id} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} aria-invalid={!!error} /></Field>
);

export function LsReviewModal({ asId, onClose }: { asId: string; onClose: () => void }) {
  const { p, s } = useScoped(); const as = s.assessments.find(a => a.id === asId)!; const hh = s.households.find(h => h.id === as.householdId)!;
  const [act, setAct] = useState<'forward' | 'return'>('forward'); const [note, setNote] = useState('');
  const flags = [as.answers.income === 'unknown' || !as.answers.income ? 'Income is unknown — eligibility will stay “unknown” until verified.' : '', as.gaps.some(g => g.missing.length) ? 'Some gaps have missing documents or details.' : ''].filter(Boolean);
  return (
    <ActionModal wide title={`Review assessment — ${hh.guardianName} household`} label={act === 'forward' ? 'Confirm & forward to CDPO' : 'Return for correction'} onClose={onClose} success={act === 'forward' ? { title: 'Forwarded to CDPO', text: 'The CDPO can now approve and route these cases.' } : { title: 'Returned to Anganwadi worker', text: 'A correction task and notification were created for the AWW. The original submission is preserved.' }}
      onSubmit={() => { if (act === 'return' && minText(note)) return false; lsReview(p, asId, act, note); return true; }}>
      {tried => (<>
        <p className="small muted mb">Submitted by {as.submittedBy} on {fmtDate(as.submittedAt)} · {as.id} · {as.ruleVersion}</p>
        {flags.map(f => <Callout key={f} tone="warn">{f}</Callout>)}
        <div className="tw mt-s"><table><thead><tr><th>Possible gap</th><th>Why identified</th><th>Priority</th></tr></thead><tbody>{as.gaps.map(g => <tr key={g.key}><td><b>{g.title}</b><br /><span className="xs muted">{g.sector} → {deptName[g.dept]}</span></td><td className="small">{g.reason}</td><td><PriorityBadge p={g.priority} urgent={g.urgent} /></td></tr>)}</tbody></table></div>
        <div className="mt"><Radios name="lsact" label="Your decision" value={act} onChange={v => setAct(v as 'forward')} options={[['forward', 'Confirm & forward to CDPO'], ['return', 'Return for correction']]} /></div>
        <NoteField id="lsn" label={act === 'return' ? 'What should the AWW correct?' : 'Review note (optional)'} required={act === 'return'} value={note} onChange={setNote} error={tried && act === 'return' ? minText(note) : ''} placeholder={act === 'return' ? 'e.g. Please confirm income and toilet status' : 'e.g. Verified with visit notes'} />
      </>)}
    </ActionModal>
  );
}

export function CdpoModal({ asId, onClose }: { asId: string; onClose: () => void }) {
  const { p, s } = useScoped(); const as = s.assessments.find(a => a.id === asId)!; const hh = s.households.find(h => h.id === as.householdId)!;
  const ints = s.interventions.filter(i => i.assessmentId === asId && i.stage === 4);
  const [routes, setRoutes] = useState<Record<string, { route: boolean; dept: DeptId }>>(() => Object.fromEntries(ints.map(i => [i.id, { route: true, dept: i.dept }]))); const [note, setNote] = useState('');
  const n = Object.values(routes).filter(r => r.route).length;
  return (
    <ActionModal wide title={`Approve & route — ${hh.guardianName} household`} label={n ? `Approve & route ${n} case(s)` : 'Request further verification'} onClose={onClose} success={n ? { title: 'Cases routed', text: `${n} independent intervention(s) were created for the departments. Nodal officers have been notified.` } : { title: 'Sent back for verification', text: 'The Lady Supervisor has been asked to verify again.' }}
      onSubmit={() => { if (!n && minText(note)) return false; cdpoDecide(p, asId, routes, note); return true; }}>
      {tried => (<>
        <Callout>Each case becomes <b>independent</b>: it has its own department, officer, deadline and closure conditions. Untick a case to ask for more verification instead.</Callout>
        <div className="tw mt-s"><table><thead><tr><th>Route?</th><th>Case</th><th>Department</th><th>Priority</th></tr></thead><tbody>{ints.map(i => <tr key={i.id}><td><input type="checkbox" aria-label={`Route ${i.title}`} checked={routes[i.id].route} onChange={e => setRoutes({ ...routes, [i.id]: { ...routes[i.id], route: e.target.checked } })} /></td><td><b>{i.title}</b><br /><span className="xs muted">{i.beneficiary} · {i.id}</span></td><td><select aria-label={`Department for ${i.title}`} value={routes[i.id].dept} onChange={e => setRoutes({ ...routes, [i.id]: { ...routes[i.id], dept: e.target.value as DeptId } })}>{deptList.map(d => <option key={d} value={d}>{deptName[d]}</option>)}</select></td><td><PriorityBadge p={i.priority} urgent={i.urgent} /></td></tr>)}</tbody></table></div>
        <div className="mt" /><NoteField id="cn" label={n ? 'Approval note (optional)' : 'What needs further verification?'} required={!n} value={note} onChange={setNote} error={tried && !n ? minText(note) : ''} />
      </>)}
    </ActionModal>
  );
}

export function AllocateModal({ i, onClose }: { i: Intervention; onClose: () => void }) {
  const { p, s } = useScoped(); const offs = officersOf(i.dept); const [o, setO] = useState(offs[0]?.id ?? ''); const [note, setNote] = useState('');
  const load = (id: string) => s.interventions.filter(x => x.assignedOfficerId === id && x.stage < 13 && x.flag !== 'not_eligible').length;
  return (
    <ActionModal title={`Allocate case ${i.id}`} label="Allocate" onClose={onClose} success={{ title: 'Case allocated', text: 'The officer has been notified and the family sees who is checking their request.' }} onSubmit={() => { if (!o) return false; nodalAssign(p, i.id, o, note); return true; }}>
      {() => (<><p className="mb"><b>{i.title}</b> — {i.beneficiary} {i.urgent && <Badge tone="crit">Urgent</Badge>}</p>
        <Field label="Designated officer" required htmlFor="ao"><select id="ao" value={o} onChange={e => setO(e.target.value)}>{offs.map(x => <option key={x.id} value={x.id}>{x.name} — {x.title} ({load(x.id)} open cases)</option>)}</select></Field>
        <NoteField id="an" label="Instruction (optional)" required={false} value={note} onChange={setNote} /></>)}
    </ActionModal>
  );
}

export function EligibilityModal({ i, onClose }: { i: Intervention; onClose: () => void }) {
  const { p } = useScoped(); const sc = schemeById(i.schemeId)!; const [r, setR] = useState<'eligible' | 'missing_info' | 'not_eligible'>('eligible'); const [note, setNote] = useState('');
  const pend = i.documents.filter(d => d.status !== 'verified' && d.status !== 'na');
  return (
    <ActionModal wide title={`Check eligibility — ${i.id}`} label="Record eligibility check" onClose={onClose}
      success={r === 'eligible' ? { title: pend.length ? 'Documents requested' : 'Eligibility recorded', text: pend.length ? 'Eligibility looks met, but documents must be verified first. The AWW and family were notified.' : 'The case is ready for an official decision.' } : r === 'missing_info' ? { title: 'Information requested', text: 'The AWW and family were asked for the missing information. The case is paused with “pending clarification”.' } : { title: 'Recorded as not eligible', text: 'The reason is documented and shown to the family in simple words. They can still ask for help.' }}
      onSubmit={() => { if ((r !== 'eligible' && minText(note)) ) return false; officerEligibility(p, i.id, r, note); return true; }}>
      {tried => (<>
        <div className="grid g2"><div><h3>Scheme criteria <InfoTip title="Rule version">{i.eligibility.ruleVersion}. Criteria are illustrative.</InfoTip></h3><ul className="small" style={{ paddingLeft: '1.1rem' }}>{sc.criteria.map(c => <li key={c}>{c}</li>)}</ul></div>
          <div><h3>Available information</h3><p className="small">Screening result: <EligBadge s={i.eligibility.status} /></p><ul className="small" style={{ paddingLeft: '1.1rem' }}><li>{i.reason}</li>{i.eligibility.missing.map(m => <li key={m} className="muted">Missing: {m}</li>)}</ul></div></div>
        <h3 className="mt-s">Required documents</h3><div className="tw"><table><tbody>{i.documents.map(d => <tr key={d.id}><td>{d.name}</td><td><DocBadge s={d.status} /></td></tr>)}</tbody></table></div>
        <div className="mt" /><Radios name="er" label="Your finding" value={r} onChange={v => setR(v as 'eligible')} options={[['eligible', 'Criteria appear met'], ['missing_info', 'More information needed'], ['not_eligible', 'Not eligible']]} />
        <NoteField id="en" label={r === 'eligible' ? 'Note (optional)' : r === 'missing_info' ? 'What information is needed?' : 'Reason (shown to family in plain words)'} required={r !== 'eligible'} value={note} onChange={setNote} error={tried && r !== 'eligible' ? minText(note) : ''} />
        {r === 'not_eligible' && <Callout tone="warn">Not-eligible decisions need a documented reason. Missing information alone is <b>not</b> a reason — choose “More information needed” instead.</Callout>}
      </>)}
    </ActionModal>
  );
}

export function DecisionModal({ i, onClose }: { i: Intervention; onClose: () => void }) {
  const { p } = useScoped(); const [ref, setRef] = useState(''); const [r, setR] = useState<'approve' | 'reject'>('approve'); const [note, setNote] = useState('');
  const refErr = !/^[A-Za-z0-9/-]{4,20}$/.test(ref) ? 'Enter the sanction order reference (4–20 letters, digits, - or /), e.g. SAN-26-0415.' : '';
  return (
    <ActionModal title={`Official decision — ${i.id}`} label="Record decision" onClose={onClose} success={r === 'approve' ? { title: 'Approved and sanctioned', text: 'Next step: record delivery of the benefit or service.' } : { title: 'Recorded as not eligible', text: 'The reason is documented.' }}
      onSubmit={() => { if (r === 'approve') { if (refErr) return false; officerSanction(p, i.id, `Sanction order ref ${ref.slice(0, 3)}••••${ref.slice(-2)}. ${note}`); } else { if (minText(note)) return false; officerEligibility(p, i.id, 'not_eligible', note); } return true; }}>
      {tried => (<><Radios name="dc" label="Decision" value={r} onChange={v => setR(v as 'approve')} options={[['approve', 'Approve / sanction'], ['reject', 'Not eligible']]} />
        {r === 'approve' && <TextField id="dr" label="Sanction order reference" required value={ref} onChange={setRef} placeholder="e.g. SAN-26-0415" hint="Enter reference number. Only a masked version is shown elsewhere." error={tried ? refErr : ''} />}
        <NoteField id="dn" label={r === 'reject' ? 'Reason' : 'Note (optional)'} required={r === 'reject'} value={note} onChange={setNote} error={tried && r === 'reject' ? minText(note) : ''} /></>)}
    </ActionModal>
  );
}

const deliveryFields: Record<string, { k: string; label: string; ph: string; hint: string; re?: RegExp; err?: string }[]> = {
  Health: [{ k: 'svc', label: 'Service provided', ph: 'e.g. Booster dose / health check', hint: 'What was done?' }, { k: 'by', label: 'Provider / site', ph: 'e.g. Kansbahal PHC', hint: 'Where was it given?' }],
  Nutrition: [{ k: 'svc', label: 'Service provided', ph: 'e.g. Medical examination, plan shared', hint: 'What was done?' }, { k: 'by', label: 'Provider / site', ph: 'e.g. Sundargarh CHC', hint: 'Where?' }],
  'Food Security': [{ k: 'card', label: 'Updated ration card reference', ph: 'e.g. RC-••••5521', hint: 'Enter reference number (masked).' }, { k: 'mem', label: 'Members now listed', ph: 'e.g. 6', hint: 'Number of members', re: /^\d{1,2}$/, err: 'Enter a number such as 6.' }],
  Housing: [{ k: 'amt', label: 'Instalment amount (₹)', ph: 'e.g. 40000', hint: 'Digits only', re: /^\d{3,7}$/, err: 'Enter the amount in rupees, digits only.' }, { k: 'stg', label: 'Construction stage', ph: 'e.g. Foundation', hint: 'Which stage?' }],
  'Social Security': [{ k: 'amt', label: 'Amount credited (₹)', ph: 'e.g. 700', hint: 'Digits only', re: /^\d{2,6}$/, err: 'Enter the amount in rupees, digits only.' }, { k: 'bank', label: 'Credit reference (masked)', ph: 'e.g. TXN-••••4471', hint: 'Enter reference number.' }],
  'Water & Sanitation': [{ k: 'what', label: 'What was installed', ph: 'e.g. Tap connection / toilet', hint: 'Facility delivered' }, { k: 'loc', label: 'Location', ph: 'e.g. Ward 7 courtyard', hint: 'Where?' }],
  'Education & Development': [{ k: 'what', label: 'Support provided', ph: 'e.g. First early-intervention session', hint: 'What was provided?' }],
};
export function DeliveryModal({ i, onClose }: { i: Intervention; onClose: () => void }) {
  const { p } = useScoped(); const fs = deliveryFields[i.sector]; const [v, setV] = useState<Record<string, string>>({}); const [ev, setEv] = useState(''); const [check, setCheck] = useState(false);
  const errs = fs.map(f => (!v[f.k]?.trim() ? 'This is required.' : f.re && !f.re.test(v[f.k].trim()) ? f.err ?? 'Check this value.' : ''));
  return (
    <ActionModal title={`${i.flag === 'reopened' ? 'Record re-delivery' : 'Record delivery'} — ${i.id}`} label="Report delivery" onClose={onClose} success={{ title: 'Delivery reported', text: 'This is the department’s report only. The case stays open until the family or an authorised checker independently confirms receipt.' }}
      onSubmit={() => { if (errs.some(Boolean) || !check) return false; officerDeliver(p, i.id, `${i.title} — ` + fs.map(f => `${f.label}: ${v[f.k]}`).join('; '), ev); return true; }}>
      {tried => (<>
        <Callout>Reporting delivery does <b>not</b> close the case. {i.flag === 'reopened' && 'This case was reopened after a dispute; the earlier delivery record stays in the history.'}</Callout><div className="mt" />
        {fs.map((f, k) => <TextField key={f.k} id={'df' + f.k} label={f.label} required value={v[f.k] ?? ''} onChange={x => setV({ ...v, [f.k]: x })} placeholder={f.ph} hint={f.hint} error={tried ? errs[k] : ''} />)}
        <TextField id="dev" label="Evidence reference (photo / receipt number)" value={ev} onChange={setEv} placeholder="e.g. EVD-0412" hint="Optional. Only a reference is stored in this prototype." />
        <label className="chk"><input type="checkbox" checked={check} onChange={e => setCheck(e.target.checked)} /><span>I confirm this delivery actually took place. {tried && !check && <span className="err">Please tick to confirm.</span>}</span></label>
      </>)}
    </ActionModal>
  );
}

export function ReceiptModal({ i, ok, onClose }: { i: Intervention; ok: boolean; onClose: () => void }) {
  const { p } = useScoped(); const [note, setNote] = useState(''); const guardian = p.role === 'guardian';
  return (
    <ActionModal title={ok ? 'Confirm you received it' : 'Report a problem'} label={ok ? 'Yes, I received it' : 'Submit problem'} danger={!ok} onClose={onClose}
      success={ok ? { title: 'Thank you — receipt confirmed', text: 'The case will now move to final verification and closure.' } : { title: 'We will look into it', text: 'The case was reopened. The earlier delivery record is kept, and an independent officer will check.' }}
      onSubmit={() => { if (!ok && minText(note)) return false; confirmReceipt(p, i.id, ok, note); return true; }}>
      {tried => (<><p className="mb">{guardian ? <>The department says <b>“{i.title}”</b> was delivered{i.delivery ? ` on ${fmtDate(i.delivery.at)}` : ''}. {ok ? 'Did you receive it?' : 'Please tell us what went wrong.'}</> : <>Recording independent receipt check for <b>{i.title}</b> as an authorised checker.</>}</p>
        <NoteField id="rn" label={ok ? 'Comment (optional)' : 'What happened?'} required={!ok} value={note} onChange={setNote} error={tried && !ok ? minText(note) : ''} placeholder={ok ? 'e.g. Received on 20 Dec' : 'e.g. Money did not come to my bank account'} /></>)}
    </ActionModal>
  );
}

export function UploadModal({ i, docId, onClose }: { i: Intervention; docId: string; onClose: () => void }) {
  const { p } = useScoped(); const d = i.documents.find(x => x.id === docId)!; const [ref, setRef] = useState(''); const [file, setFile] = useState('');
  const err = !/^[A-Za-z0-9/-]{4,20}$/.test(ref) ? 'Enter the document reference number (4–20 letters, digits, - or /).' : '';
  return (
    <ActionModal title={`Upload: ${d.name}`} label="Submit for review" onClose={onClose} success={{ title: 'Document submitted', text: 'The department officer will review it. Only a masked reference is stored in this demo.' }} onSubmit={() => { if (err || !file) return false; uploadDoc(p, i.id, docId, ref); return true; }}>
      {tried => (<><Callout>Simulated upload — no file leaves your device. Never type full ID numbers here.</Callout><div className="mt" />
        <Field label="Photo or scan" required htmlFor="uf" error={tried && !file ? 'Please choose a file or use the sample.' : ''}><div className="row wrap"><button className="btn" type="button" onClick={() => setFile('sample-document.jpg')}>Use sample photo</button><span className="small">{file ? `Selected: ${file}` : 'No file chosen'}</span></div></Field>
        <TextField id="ur" label="Document reference number" required value={ref} onChange={setRef} placeholder="e.g. BC-2024-8841" hint="Enter reference number. It will be masked after saving." error={tried ? err : ''} />
        {d.alt && <p className="small muted">Accepted alternative: {d.alt}</p>}</>)}
    </ActionModal>
  );
}
export function RejectDocModal({ i, docId, onClose }: { i: Intervention; docId: string; onClose: () => void }) {
  const { p } = useScoped(); const [note, setNote] = useState('');
  return <ActionModal title="Ask for document again" label="Send request" onClose={onClose} success={{ title: 'Request sent', text: 'The family has been asked to submit the document again.' }} onSubmit={() => { if (minText(note)) return false; verifyDoc(p, i.id, docId, false, note); return true; }}>{tried => <NoteField id="rj" label="Why can’t it be accepted?" value={note} onChange={setNote} error={tried ? minText(note) : ''} placeholder="e.g. Photo is blurred" />}</ActionModal>;
}
export function ClarifyModal({ i, onClose }: { i: Intervention; onClose: () => void }) {
  const { p } = useScoped(); const [note, setNote] = useState('');
  return <ActionModal title="Provide requested information" label="Send" onClose={onClose} success={{ title: 'Information sent', text: 'The officer has been notified and the case is no longer paused.' }} onSubmit={() => { if (minText(note)) return false; respondClarification(p, i.id, note); return true; }}>{tried => <><Callout tone="warn">Requested: {i.eligibility.missing.join(', ') || 'more information'}</Callout><div className="mt" /><NoteField id="cl" label="Your answer" value={note} onChange={setNote} error={tried ? minText(note) : ''} /></>}</ActionModal>;
}
export function FlagModal({ i, flag, onClose }: { i: Intervention; flag: 'on_hold' | 'unable_contact' | undefined; onClose: () => void }) {
  const { p } = useScoped(); const [note, setNote] = useState('');
  return <ActionModal title={flag === 'on_hold' ? 'Put case on hold' : flag === 'unable_contact' ? 'Unable to contact family' : 'Resume case'} label="Confirm" onClose={onClose} success={{ title: 'Case updated', text: 'The change is recorded in the timeline.' }} onSubmit={() => { if (flag && minText(note)) return false; setFlag(p, i.id, flag, note); return true; }}>{tried => <NoteField id="fl" label="Reason" required={!!flag} value={note} onChange={setNote} error={tried && flag ? minText(note) : ''} />}</ActionModal>;
}
export function EscalateModal({ i, onClose, title }: { i?: Intervention; onClose: () => void; title?: string }) {
  const { p } = useScoped(); const [sev, setSev] = useState<'high' | 'medium' | 'low'>('medium'); const [note, setNote] = useState(''); const [t, setT] = useState(title ?? (i ? `${i.title} — ${i.id}` : ''));
  return <ActionModal title="Escalate" label="Escalate" onClose={onClose} success={{ title: 'Escalated', text: 'The next level has been notified and the escalation is tracked.' }} onSubmit={() => { if (minText(t, 4) || minText(note)) return false; escalate(p, i?.id, t, note, sev); return true; }}>{tried => <>
    <TextField id="et" label="Subject" required value={t} onChange={setT} error={tried ? minText(t, 4) : ''} /><Radios name="sev" label="Severity" value={sev} onChange={v => setSev(v as 'high')} options={[['high', 'High'], ['medium', 'Medium'], ['low', 'Low']]} />
    <NoteField id="en2" label="What is blocking progress?" value={note} onChange={setNote} error={tried ? minText(note) : ''} /></>}</ActionModal>;
}
export const stageLabel = (n: number) => STAGES.find(s => s.n === n)?.label ?? '';
