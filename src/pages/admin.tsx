import { useState } from 'react';
import { Activity, CheckCircle2, Database, Server } from 'lucide-react';
import { useScoped } from '../access';
import { Badge, Callout, Card, Col, DataTable, Field, InfoTip, KV, PageHead, Stat, TextField, toast } from '../ui';
import { blocks, centres, deptList, deptName, personas, roleMeta, sectors } from '../data/ref';
import { fmtDT } from '../util';
import { setAccountRole, toggleAccount, updateConfig } from '../store';
import type { LogEntry, RoleId } from '../types';

const connectors = [
  { n: 'Poshan Tracker import', st: 'Simulated (mock files only)', tone: 'warn' as const, note: 'Integration approval required · field availability unconfirmed' }, { n: 'Identity / Aadhaar services', st: 'Not connected', tone: 'neutral' as const, note: 'Out of scope for this prototype' },
  { n: 'SMS gateway', st: 'Simulated', tone: 'warn' as const, note: 'No real messages are sent' }, { n: 'OCR service', st: 'Simulated in browser', tone: 'warn' as const, note: 'No documents leave the device' }, { n: 'Voice transcription', st: 'Simulated in browser', tone: 'warn' as const, note: 'No audio is captured' },
  { n: 'Department MIS (Health, Food, Housing…)', st: 'Not connected', tone: 'neutral' as const, note: 'Data entered manually by officers' },
];
export function AdminHome() {
  const { s } = useScoped();
  return (<><PageHead title="Administration" sub="System, accounts and configuration. Beneficiary records are intentionally not visible here." />
    <div className="card grid g4 mb"><Stat n={s.accounts.filter(a => a.active).length} label="Active demo accounts" sub={`${s.accounts.length} total`} /><Stat n={centres.length} label="Anganwadi Centres (master data)" /><Stat n={connectors.filter(c => c.tone === 'warn').length} label="Simulated connectors" tone="warn" /><Stat n={s.logs.length} label="Audit log entries" /></div>
    <Callout tone="warn"><b>No live integrations.</b> Every connector below is simulated or not connected. Nothing here implies a working government system link.</Callout>
    <div className="grid g2 mt"><Card title="System health (simulated)"><ul className="col" style={{ listStyle: 'none', padding: 0, margin: 0 }}>{[['Web application', 'Operational'], ['Local demo database', 'Operational'], ['Notification service', 'Simulated'], ['Backup', 'Not applicable in prototype']].map(([a, b]) => <li key={a} className="row between"><span className="row"><Server size={16} />{a}</span><Badge tone={b === 'Operational' ? 'ok' : 'neutral'} icon={b === 'Operational' ? <CheckCircle2 size={12} /> : undefined}>{b}</Badge></li>)}</ul></Card>
      <Card title="Recent operational activity">{s.logs.slice(0, 6).map(l => <p key={l.id} className="small" style={{ padding: '.25rem 0' }}><b>{l.actor}</b> — {l.action} <span className="muted">· {l.target}</span><br /><span className="xs muted">{fmtDT(l.at)}</span></p>)}</Card></div></>);
}
export function Accounts() {
  const { p, s } = useScoped();
  const cols: Col<typeof s.accounts[number]>[] = [
    { key: 'n', header: 'Account', sort: a => a.name, exp: a => a.name, render: a => <b>{a.name}</b> },
    { key: 'r', header: 'Role assignment', sort: a => a.role, exp: a => a.role, render: a => <select aria-label={`Role for ${a.name}`} value={a.role} onChange={e => { setAccountRole(p, a.id, e.target.value as RoleId); toast('Role assignment updated (demo).'); }} style={{ minHeight: '2.2rem' }}>{(Object.keys(roleMeta) as RoleId[]).map(r => <option key={r} value={r}>{roleMeta[r].label}</option>)}</select> },
    { key: 'j', header: 'Jurisdiction', render: a => <span className="small">{a.jurisdiction}</span>, sort: a => a.jurisdiction, exp: a => a.jurisdiction },
    { key: 's', header: 'Status', sort: a => (a.active ? 1 : 0), exp: a => (a.active ? 'active' : 'inactive'), render: a => <Badge tone={a.active ? 'ok' : 'neutral'}>{a.active ? 'Active' : 'Inactive'}</Badge> },
    { key: 'a', header: 'Action', render: a => <button className="btn sm" onClick={() => { toggleAccount(p, a.id); }}>{a.active ? 'Deactivate' : 'Activate'}</button> },
  ];
  return (<><PageHead title="Accounts & roles" sub="In production, only an authorised administrator assigns roles. The Demo Role Switcher on the login page is for reviewers only." />
    <DataTable rows={s.accounts} cols={cols} rowKey={a => a.id} search={a => a.name + a.role} pageSize={12} exportName="accounts" canExport /><p className="xs muted mt-s">Changing a role here updates the account list only; demo personas keep their built-in workspace.</p></>);
}
export function Master() {
  return (<><PageHead title="Master data" sub="Centres, sectors, blocks and departments used for jurisdiction mapping (read-only in this prototype)." />
    <div className="grid g2"><Card title="Anganwadi Centres"><div className="tw"><table><thead><tr><th>Centre</th><th>Sector</th><th>Block</th></tr></thead><tbody>{centres.map(c => <tr key={c.id}><td>{c.name}<br /><span className="xs muted">{c.village}</span></td><td>{sectors.find(x => x.id === c.sectorId)?.name}</td><td>{blocks.find(b => b.id === c.blockId)?.name}</td></tr>)}</tbody></table></div></Card>
      <div className="col"><Card title="Departments">{deptList.map(d => <p key={d} className="small" style={{ padding: '.2rem 0' }}>{deptName[d]} <span className="muted">· {personas.filter(x => x.dept === d).length} demo officers</span></p>)}</Card><Card title="Jurisdiction mapping">{personas.filter(x => !['guardian'].includes(x.role)).slice(0, 12).map(x => <p key={x.id} className="small" style={{ padding: '.15rem 0' }}><b>{x.name}</b> → {x.scope}</p>)}</Card></div></div></>);
}
export function SysHealth() {
  const { p, s } = useScoped(); const c = s.config; const [f, setF] = useState({ overall: String(c.overallDays), el: String(c.sla.eligibility), doc: String(c.sla.documents), ver: String(c.sla.verification), del: String(c.sla.delivery), rec: String(c.sla.receipt), urg: String(c.urgentHours) }); const [tried, setTried] = useState(false);
  const num = (v: string, lo: number, hi: number) => (!/^\d+$/.test(v) || Number(v) < lo || Number(v) > hi ? `Enter a whole number from ${lo} to ${hi}.` : '');
  const errs = { overall: num(f.overall, 1, 120), el: num(f.el, 1, 60), doc: num(f.doc, 1, 60), ver: num(f.ver, 1, 90), del: num(f.del, 1, 90), rec: num(f.rec, 1, 120), urg: num(f.urg, 1, 72) };
  const ord = Number(f.el) <= Number(f.doc) && Number(f.doc) <= Number(f.ver) && Number(f.ver) <= Number(f.del) && Number(f.del) <= Number(f.rec) ? '' : 'Milestone targets should not go backwards (eligibility ≤ documents ≤ verification ≤ delivery ≤ receipt).';
  const bad = Object.values(errs).some(Boolean) || !!ord;
  const sv = () => { setTried(true); if (bad) { toast('Please fix the highlighted values.', true); return; } updateConfig(p, { overallDays: +f.overall, urgentHours: +f.urg, sla: { eligibility: +f.el, documents: +f.doc, verification: +f.ver, delivery: +f.del, receipt: +f.rec } }); toast('Configuration saved. New cases will use these targets.'); };
  const fld = (k: keyof typeof f, label: string, hint: string) => <TextField id={'cf' + k} label={label} required value={f[k]} onChange={v => setF({ ...f, [k]: v })} hint={hint} inputMode="numeric" error={tried ? errs[k] : ''} />;
  return (<><PageHead title="System health & configuration" sub="Connector status and pilot parameters." />
    <Card title="Import connector status" className="mb" tip={<InfoTip title="Honest status">Nothing is shown as live unless it truly is. This prototype has no live government integration.</InfoTip>}><div className="tw"><table><thead><tr><th>Connector</th><th>Status</th><th>Note</th></tr></thead><tbody>{connectors.map(x => <tr key={x.n}><td><Database size={14} /> {x.n}</td><td><Badge tone={x.tone}>{x.st}</Badge></td><td className="small">{x.note}</td></tr>)}</tbody></table></div></Card>
    <Card title="Pilot timeline configuration" tip={<InfoTip title="Illustrative targets">The 26-day overall timeline is a configurable pilot target — not an official scheme deadline.</InfoTip>}>
      <div className="grid g3">{fld('overall', 'Overall target (days)', 'Illustrative pilot target. Default 26.')}{fld('urg', 'Urgent medical target (hours)', 'Immediate-priority workflow.')}</div>
      <h3 className="mb">Milestone targets (days from case creation)</h3><div className="grid g3">{fld('el', 'Eligibility assessment', 'e.g. 7')}{fld('doc', 'Document submission', 'e.g. 10')}{fld('ver', 'Official verification', 'e.g. 14')}{fld('del', 'Benefit delivery', 'e.g. 21')}{fld('rec', 'Independent receipt confirmation', 'e.g. 26')}</div>
      {tried && ord && <p className="err">{ord}</p>}<button className="btn primary mt" onClick={sv}>Save configuration</button></Card></>);
}
export function Logs() {
  const { s } = useScoped(); const [role, setRole] = useState('all');
  const rows = s.logs.filter(l => role === 'all' || l.role === role);
  const cols: Col<LogEntry>[] = [{ key: 't', header: 'When', sort: l => l.at, exp: l => l.at, render: l => <span className="small nowrap">{fmtDT(l.at)}</span> }, { key: 'a', header: 'Who', sort: l => l.actor, exp: l => l.actor, render: l => <span><b className="small">{l.actor}</b> <Badge tone="outline">{l.role}</Badge></span> }, { key: 'x', header: 'Action', sort: l => l.action, exp: l => l.action, render: l => l.action }, { key: 'g', header: 'Target', sort: l => l.target, exp: l => l.target, render: l => <span className="small">{l.target}</span> }];
  return (<><PageHead title="Audit logs" sub="Every operational action is traceable. Entries are append-only." /><Callout><Activity size={16} /> Beneficiary data is not displayed here — only action names and record identifiers.</Callout><div className="mt" />
    <DataTable rows={rows} cols={cols} rowKey={l => l.id} search={l => `${l.actor} ${l.action} ${l.target}`} initialSort={{ key: 't', dir: -1 }} pageSize={15} exportName="audit-log" canExport filters={<select aria-label="Filter by role" value={role} onChange={e => setRole(e.target.value)}><option value="all">All roles</option>{Array.from(new Set(s.logs.map(l => l.role))).map(r => <option key={r}>{r}</option>)}</select>} /></>);
}
export const _k = KV; export const _f = Field;
