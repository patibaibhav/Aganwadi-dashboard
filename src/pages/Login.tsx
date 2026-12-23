import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ListChecks, Lock, ShieldCheck } from 'lucide-react';
import { Ic } from '../ui';
import { personas, roleMeta } from '../data/ref';
import { setUi, useUi } from '../store';
import type { RoleId } from '../types';

export const roleIcon: Record<RoleId, string> = { aww: 'baby', ls: 'check', cdpo: 'building', dswo: 'chart', collector: 'map', nodal: 'inbox', officer: 'truck', auditor: 'search', guardian: 'house', admin: 'shield' };
const roleBlurb: Record<RoleId, string> = {
  aww: 'Mobile field workspace: children, households, visits', ls: 'Review submissions across your sector', cdpo: 'Approve and route interventions in your project',
  dswo: 'Data imports, quality and district programme view', collector: 'Aggregate decision view — no personal details by default', nodal: 'Allocate referrals within one department',
  officer: 'Verify, decide and deliver for assigned cases', auditor: 'Independent inspections and findings', guardian: 'Simple family view of children and benefits', admin: 'Accounts, configuration and system health',
};

export function Scene() {
  return (
    <svg className="bg" viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: .5 }}>
      <circle cx="680" cy="120" r="220" fill="#fff" fillOpacity=".08" /><circle cx="120" cy="720" r="300" fill="#fff" fillOpacity=".08" />
      <g fill="none" stroke="#fff" strokeOpacity=".14" strokeWidth="1.5"><circle cx="400" cy="400" r="180" /><circle cx="400" cy="400" r="280" /></g>
      <circle cx="590" cy="214" r="9" fill="#F5A524" />
    </svg>
  );
}

export function LoginPanel() {
  const [role, setRole] = useState<RoleId>('dswo'); const ps = personas.filter(p => p.role === role); const [pid, setPid] = useState(ps[0].id);
  const go = useNavigate(); const ui = useUi();
  const choose = (r: RoleId) => { setRole(r); setPid(personas.find(p => p.role === r)!.id); };
  const enter = () => { setUi({ personaId: pid, scope: 'all' }); go('/'); };
  return (
    <div>
      <div>
        <p className="muted small" style={{ margin: '.3rem 0 1.1rem' }}>Pick a role to explore. The <b>Demo Role Switcher</b> is for reviewers only — in the real system an administrator assigns roles.</p>
        <div className="rolegrid" role="radiogroup" aria-label="Demo Role Switcher">
          {(Object.keys(roleMeta) as RoleId[]).map(r => (
            <button key={r} role="radio" aria-checked={role === r} className={`rolecard ${role === r ? 'on' : ''}`} onClick={() => choose(r)}>
              <span className="ic"><Ic n={roleIcon[r]} size={16} /></span><b>{roleMeta[r].label}</b>
            </button>))}
        </div>
        <p className="small muted" style={{ margin: '.8rem 0 .2rem', minHeight: '2.4em' }}><b style={{ color: 'var(--text)' }}>{roleMeta[role].label}:</b> {roleBlurb[role]}</p>
        {ps.length > 1 && <div className="field" style={{ marginBottom: '.5rem' }}><label htmlFor="persona">Demo identity</label><select id="persona" value={pid} onChange={e => setPid(e.target.value)}>{ps.map(p => <option key={p.id} value={p.id}>{p.name} — {p.title}</option>)}</select></div>}
        <div className="row mt wrap"><button className="btn primary lg" onClick={enter}>Continue as {personas.find(p => p.id === pid)!.name}<ArrowRight size={18} /></button>
          <span className="row small muted"><ShieldCheck size={16} />No password in demo</span></div>
        <p className="xs muted" style={{ marginTop: '1.2rem' }}>Suggested path: DSWO → Anganwadi Worker → Lady Supervisor → CDPO → Nodal → Officer → Guardian → Auditor.</p>
      </div>
    </div>
  );
}
