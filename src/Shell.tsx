import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Accessibility, Bell, ChevronDown, ChevronsLeft, ChevronsRight, HelpCircle, LogOut, MoreHorizontal, RefreshCw, Repeat, Search, WifiOff } from 'lucide-react';
import { Ic, Logo, Modal, OfflineBar, Radios, ToastHost, Badge, toast } from './ui';
import { setPrefs, setUi, useApp, usePersona, useUi, resetDemo } from './store';
import { nav, useT } from './nav';
import { centreName, personas, roleMeta, schemes } from './data/ref';
import { noticesFor, scopeData, scopeOptions } from './access';
import type { Persona, RoleId } from './types';
import { ageText } from './util';

const crumbLabel = (path: string, p: Persona, t: (s: string) => string) => {
  const item = nav[p.role].find(n => n.path === '/' + path.split('/')[1]);
  return item ? t(item.label) : path.split('/')[1]?.replace(/-/g, ' ') ?? 'Home';
};

export function AccessibilityPanel({ onClose }: { onClose: () => void }) {
  const u = useUi();
  return (
    <Modal title="Accessibility settings" onClose={onClose} footer={<button className="btn primary" onClick={onClose}>Done</button>}>
      <p className="small muted mb">Changes apply immediately to every page and are remembered on this device.</p>
      <Radios name="fs" label="Text size" value={u.prefs.font} onChange={v => setPrefs({ font: v as 'standard' })} options={[['standard', 'Standard'], ['large', 'Large'], ['xl', 'Extra large']]} />
      <Radios name="theme" label="Colour mode" value={u.prefs.theme} onChange={v => setPrefs({ theme: v as 'light' })} options={[['light', 'Light'], ['dark', 'Dark'], ['system', 'Follow device']]} />
      <Radios name="lang" label="Language / ଭାଷା" value={u.prefs.lang} onChange={v => setPrefs({ lang: v as 'en' })} options={[['en', 'English'], ['hi', 'हिन्दी (Hindi) — landing page only'], ['or', 'ଓଡ଼ିଆ (Odia)']]} />
      <p className="hint" style={{ marginTop: '-.6rem', marginBottom: '1rem' }}>Odia covers menus, headings and key buttons in this prototype. More languages (e.g. Hindi, Sambalpuri) can be added through the same language list.</p>
      {([['contrast', 'High-contrast mode', 'Stronger borders and text colours.'], ['motion', 'Reduce motion', 'Turns off animations and chart movement.'], ['labels', 'Show text labels next to icons', 'Adds words beside icon-only buttons.']] as const).map(([k, l, h]) => (
        <label key={k} className={`chk ${u.prefs[k] ? 'on' : ''}`} style={{ marginBottom: '.5rem' }}><input type="checkbox" checked={u.prefs[k]} onChange={e => setPrefs({ [k]: e.target.checked })} /><span><b>{l}</b><br /><span className="hint">{h}</span></span></label>
      ))}
    </Modal>
  );
}

const TOURS: Record<RoleId, { t: string; x: string; sel?: string }[]> = (() => {
  const base = (dash: string, task: string, rec: string, prog: string): { t: string; x: string; sel?: string }[] => [
    { t: 'Your dashboard', x: dash, sel: '[data-tour=main]' }, { t: 'Main navigation', x: 'These sections are only the ones your role needs. Items you cannot use are hidden.', sel: '[data-tour=nav]' },
    { t: 'Your primary tasks', x: task, sel: '[data-tour=primary]' }, { t: 'Create or update a record', x: rec }, { t: 'Check progress', x: prog },
    { t: 'Where to find help', x: 'Tap the “?” help icon for tutorials, a glossary and scheme guides. Small “i” circles explain unfamiliar words and show data sources. You can replay this tour from the Help page.', sel: '[data-tour=help]' },
  ];
  return {
    aww: base('Start here each day: today’s tasks, children due for measurement and pending home visits come first.', 'Open a household and start a household assessment — it is divided into short steps and can be saved as a draft.', 'Open a child → “Record measurement”, or a household → “Start assessment”. Use Visits to plan or record a home visit.', 'Each case shows a 13-step lifecycle. After you submit an assessment, the Lady Supervisor is notified automatically.'),
    ls: base('Assessments awaiting your review are at the top, followed by centre performance.', 'Open Reviews to confirm and forward an assessment to the CDPO, or return it with a reason.', 'Use Field Checks to record your own independent measurement or request a remeasurement.', 'Interventions show where each case is in its lifecycle across your sector.'),
    cdpo: base('Pending referral approvals and escalations are shown before project statistics.', 'Open Approvals to approve and route each gap to the right department.', 'Use Department Coordination to raise a cross-department request.', 'Interventions and Reports show completed versus overdue cases.'),
    dswo: base('Import health, data quality and coverage gaps for the district.', 'Open Data Imports to run a simulated import and review conflicts.', 'In Data Quality, resolve duplicates and correction requests.', 'Welfare Coverage and Audits show verified results.'),
    collector: base('Aggregate indicators only. Individual names are not shown by default.', 'Review Department Performance and Escalations for bottlenecks.', 'Raise a coordination request or escalate an unresolved issue from Escalations.', 'Audits show independently verified outcomes.'),
    nodal: base('Incoming referrals and overdue cases for your department.', 'Open Incoming Referrals and allocate each case to an officer.', 'Use Assignments to see workload and reassign if needed.', 'Department Cases show every case in your department only.'),
    officer: base('Your assigned cases, documents to verify and deliveries waiting.', 'Open a case, check eligibility, verify documents, record the decision and delivery.', 'Use Field Visits to record findings for several cases in one visit.', 'The case timeline shows each step and who did it.'),
    auditor: base('Assigned inspections and any receipt disputes.', 'Open an inspection and record what you observed independently.', 'Compare the original record with your findings and add corrective actions.', 'Audit History keeps every earlier inspection intact.'),
    guardian: base('See your children, their progress and what the family needs to do next.', 'Check “Actions needed from you” on the Home page.', 'Use “Request help” to ask your Anganwadi worker for assistance, or to raise a complaint.', 'Applications & Interventions show simple progress for each request.'),
    admin: base('System health and connector status. Beneficiary data is not shown here.', 'Manage demo accounts and role assignments.', 'Edit pilot configuration in System Health & Config.', 'Audit Logs show every operational action.'),
  };
})();

function Tour({ role, onClose }: { role: RoleId; onClose: () => void }) {
  const steps = TOURS[role]; const [i, setI] = useState(0); const nav2 = useNavigate();
  useEffect(() => {
    document.querySelectorAll('.tour-hl').forEach(e => e.classList.remove('tour-hl'));
    const sel = steps[i].sel; const el = sel ? Array.from(document.querySelectorAll<HTMLElement>(sel)).find(e => e.offsetParent !== null) : null;
    if (el) { el.classList.add('tour-hl'); el.scrollIntoView({ block: 'center', behavior: 'auto' }); }
    return () => document.querySelectorAll('.tour-hl').forEach(e => e.classList.remove('tour-hl'));
  }, [i]);
  return (
    <div className="tour-card" role="dialog" aria-label="Guided tour">
      <div className="row between"><Badge tone="prim">Step {i + 1} of {steps.length}</Badge><button className="btn sm ghost" onClick={onClose}>Skip tour</button></div>
      <h3 className="mt-s">{steps[i].t}</h3><p className="small muted mt-s">{steps[i].x}</p>
      <div className="row between mt"><button className="btn sm" disabled={i === 0} onClick={() => setI(i - 1)}>Back</button>
        {i < steps.length - 1 ? <button className="btn primary sm" onClick={() => setI(i + 1)}>Next</button> : <span className="row"><button className="btn sm" onClick={() => { onClose(); nav2('/help'); }}>Open Help</button><button className="btn primary sm" onClick={onClose}>Finish</button></span>}</div>
    </div>
  );
}

export function Shell() {
  const p = usePersona()!; const ui = useUi(); const s = useApp(); const t = useT(); const loc = useLocation(); const go = useNavigate();
  const [a11y, setA11y] = useState(false); const [menu, setMenu] = useState<'role' | 'profile' | 'more' | null>(null);
  const [q, setQ] = useState(''); const [collapsedMobileSearch, setCms] = useState(false);
  const items = nav[p.role]; const mobileRole = roleMeta[p.role].mobile;
  const unread = noticesFor(s, p).filter(n => !n.readBy.includes(p.id)).length;
  const hdrRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const h = (e: MouseEvent) => { const t = e.target as HTMLElement; if (t.closest?.('.scrim,.bottomnav')) return; if (!hdrRef.current?.contains(t)) setMenu(null); }; document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, []);
  useEffect(() => { setMenu(null); setQ(''); window.scrollTo(0, 0); }, [loc.pathname]);
  const [offerTour, setOfferTour] = useState(false);
  useEffect(() => { if (!ui.onboarded[p.id]) setOfferTour(true); else setOfferTour(false); }, [p.id]);
  const scopeOpts = scopeOptions(p);
  const results = useMemo(() => {
    if (q.trim().length < 2) return [];
    const ql = q.toLowerCase(); const d = scopeData(s, p, ui.scope); const out: { label: string; sub: string; to: string }[] = [];
    const pii = !['collector', 'admin'].includes(p.role);
    if (pii) d.children.filter(c => (c.name + c.id).toLowerCase().includes(ql)).slice(0, 5).forEach(c => out.push({ label: c.name, sub: `Child · ${ageText(c.dob)} · ${c.id}`, to: '/children/' + c.id }));
    if (pii && !['guardian'].includes(p.role)) d.households.filter(h => (h.guardianName + h.headName + h.id).toLowerCase().includes(ql)).slice(0, 5).forEach(h => out.push({ label: `${h.guardianName} household`, sub: `Household · ${h.id}`, to: ['nodal', 'officer', 'auditor'].includes(p.role) ? '/interventions' : '/households/' + h.id }));
    if (!['guardian', 'admin'].includes(p.role)) {
      d.interventions.filter(i => (i.id + i.title).toLowerCase().includes(ql)).slice(0, 5).forEach(i => out.push({ label: i.title, sub: `Intervention · ${i.id}`, to: '/interventions/' + i.id }));
    }
    schemes.filter(x => x.name.toLowerCase().includes(ql)).slice(0, 3).forEach(x => out.push({ label: x.name, sub: 'Scheme Guide', to: '/schemes/' + x.id }));
    if (!['guardian', 'admin'].includes(p.role)) d.centreIds.forEach(id => { const cc = centreName(id); if (cc.toLowerCase().includes(ql)) out.push({ label: cc, sub: 'Anganwadi Centre', to: ['aww', 'ls', 'cdpo'].includes(p.role) ? '/centres' : '/' }); });
    return out.slice(0, 10);
  }, [q, s, p, ui.scope]);
  const primary = items.filter(i => i.mobile).length >= 3 ? items.filter(i => i.mobile) : items;
  const secondary = items.filter(i => !primary.includes(i));
  const [moreOpen, setMoreOpen] = useState(false);
  const inSecondary = secondary.some(i => loc.pathname === i.path || (i.path !== '/' && loc.pathname.startsWith(i.path + '/')));
  useEffect(() => { if (inSecondary) setMoreOpen(true); }, [inSecondary]);
  const link = (n: typeof items[number]) => <NavLink key={n.path} to={n.path} end={n.path === '/'} className={({ isActive }) => `nl ${isActive ? 'active' : ''}`} title={t(n.label)}><Ic n={n.icon} size={18} /><span className="t">{t(n.label)}</span></NavLink>;
  const mobileItems = items.length <= 5 ? items : items.filter(i => i.mobile).slice(0, 4);
  const needMore = items.length > 5;
  const lbl = (txt: string) => (ui.prefs.labels ? <span className="iconlabel">{txt}</span> : null);

  return (
    <div className={`shell ${ui.sidebarCollapsed ? 'collapsed' : ''} ${ui.prefs.labels ? 'labels' : ''} ${mobileRole ? 'touch' : ''}`}>
      <a href="#main" className="sr" onFocus={e => e.currentTarget.classList.remove('sr')}>Skip to main content</a>
      <aside className="sidebar" aria-label="Main navigation" data-tour="nav">
        <div className="brand"><Logo size={34} /><span className="bt">Integrated Anganwadi &amp; Household Welfare<small>Sundargarh pilot · prototype</small></span></div>
        <nav className="col" style={{ gap: '.15rem' }}>{primary.map(link)}
          {secondary.length > 0 && <><button className={`nl nl-more ${moreOpen ? 'open' : ''}`} onClick={() => setMoreOpen(!moreOpen)} aria-expanded={moreOpen}><span className="t">{moreOpen ? 'Fewer' : `More (${secondary.length})`}</span><ChevronDown size={15} className="chev" /></button>{moreOpen && secondary.map(link)}</>}</nav>
        <div className="sb-foot"><button className="nl" style={{ background: 'none', border: 0, width: '100%', cursor: 'pointer' }} onClick={() => setUi({ sidebarCollapsed: !ui.sidebarCollapsed })} aria-label={ui.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{ui.sidebarCollapsed ? <ChevronsRight size={20} /> : <ChevronsLeft size={20} />}<span className="t">Collapse</span></button><div className="t xs" style={{ padding: '.4rem .75rem', opacity: .75 }}>Demo prototype · fictional data</div></div>
      </aside>
      <div className="main">
        <header className="header" ref={hdrRef}>
          <span className="hide-d row"><Logo size={30} /></span>
          <div className="search" data-tour="search"><Search size={16} aria-hidden="true" /><input type="search" aria-label="Search children, households, cases and schemes" placeholder={`${t('Search')} — ${['collector', 'admin'].includes(p.role) ? 'centres, cases, schemes' : 'children, households, case IDs, schemes'}`} value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && results[0]) go(results[0].to); }} />
            {q.length >= 2 && <div className="sresults" role="listbox">{results.length ? results.map((r, i) => <Link key={i} to={r.to} role="option"><span className="grow"><b className="small">{r.label}</b><br /><span className="xs muted">{r.sub}</span></span></Link>) : <p className="small muted" style={{ padding: '.6rem' }}>No matches within your permitted records.</p>}</div>}
          </div>
          <div className="grow" />
          {scopeOpts.length > 0 && <label className="row hide-m small"><span className="sr">Scope</span><select aria-label="Scope selector" value={ui.scope} onChange={e => setUi({ scope: e.target.value })} style={{ minHeight: '2.4rem', width: 'auto' }}>{scopeOpts.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}</select></label>}
          <div style={{ position: 'relative' }}>
            <button className="btn sm" onClick={() => setMenu(menu === 'role' ? null : 'role')} aria-expanded={menu === 'role'} aria-haspopup="menu" aria-label="Demo Role Switcher" title="Demo Role Switcher (demo only)" data-tour="roleswitch"><Repeat size={15} /><span className="hide-m">Switch role</span><span className="hide-d">Role</span></button>
            {menu === 'role' && <RoleMenu onPick={() => setMenu(null)} />}
          </div>
          <Link className="iconbtn" to="/help" aria-label="Help and learning centre" data-tour="help"><HelpCircle size={21} />{lbl('Help')}</Link>
          <Link className="iconbtn" to="/notifications" aria-label={`Notifications, ${unread} unread`} data-tour="notif"><Bell size={21} />{unread > 0 && <span className="ping">{unread}</span>}{lbl('Alerts')}</Link>
          <div style={{ position: 'relative' }}>
            <button className="iconbtn" style={{ gap: '.5rem', paddingRight: '.4rem' }} onClick={() => setMenu(menu === 'profile' ? null : 'profile')} aria-expanded={menu === 'profile'} aria-haspopup="menu" aria-label="Profile menu"><span className="avatar">{p.initials}</span><span className="hide-m small bold" style={{ textAlign: 'left', lineHeight: 1.2 }}>{p.name}<br /><span className="muted xs" style={{ fontWeight: 500 }}>{roleMeta[p.role].short}</span></span></button>
            {menu === 'profile' && (
              <div className="menu" role="menu">
                <div style={{ padding: '.5rem .65rem' }}><b>{p.name}</b><br /><span className="small muted">{p.title}</span><br /><span className="xs muted">Scope: {p.scope}</span></div><hr style={{ border: 0, borderTop: '1px solid var(--border)' }} />
                <button className="mi" role="menuitem" onClick={() => { setMenu(null); setA11y(true); }}><Accessibility size={16} />Accessibility settings</button>
                <button className="mi" role="menuitem" onClick={() => { setMenu(null); setPrefs({ lang: ui.prefs.lang === 'en' ? 'or' : 'en' }); }}><span style={{ width: 16, textAlign: 'center' }}>ଅ</span>Language: {ui.prefs.lang === 'en' ? 'Switch to ଓଡ଼ିଆ' : 'Switch to English'}</button>
                {mobileRole && <button className="mi" role="menuitem" onClick={() => { setUi({ offline: !ui.offline }); setMenu(null); toast(ui.offline ? 'Back online (simulated). Drafts synced.' : 'Offline mode simulated. Drafts will sync later.'); }}><WifiOff size={16} />{ui.offline ? 'Go online (simulation)' : 'Simulate offline'}</button>}
                <button className="mi" role="menuitem" onClick={() => { setMenu(null); setUi({ tourOpen: true }); }}><HelpCircle size={16} />Replay guided tour</button>
                <button className="mi" role="menuitem" onClick={() => { if (confirm('Reset all demo data and settings to the starting state?')) { resetDemo(); toast('Demo data reset.'); go('/'); } }}><RefreshCw size={16} />Reset demo data</button>
                <button className="mi" role="menuitem" onClick={() => { setUi({ personaId: null }); go('/welcome'); }}><LogOut size={16} />Sign out of demo</button>
              </div>)}
          </div>
        </header>
        <OfflineBar />
        <main id="main" className="content" key={loc.pathname} tabIndex={-1} data-tour="main">
          <PageCrumbs path={loc.pathname} p={p} t={t} />
          <Outlet />
        </main>
      </div>
      <nav className="bottomnav" aria-label="Mobile navigation">
        {mobileItems.map(n => <NavLink key={n.path} to={n.path} end={n.path === '/'} className={({ isActive }) => (isActive ? 'active' : '')}><Ic n={n.icon} size={22} />{t(n.label).split(' ').slice(0, 2).join(' ')}</NavLink>)}
        {needMore && <button onClick={() => setMenu(menu === 'more' ? null : 'more')} aria-label="More sections"><MoreHorizontal size={22} />More</button>}
      </nav>
      {menu === 'more' && <Modal title="All sections" onClose={() => setMenu(null)}><div className="col">{[...items, ...(items.some(i => i.path === '/notifications') ? [] : [{ label: 'Notifications', path: '/notifications', icon: 'bell' }]), ...(items.some(i => i.path === '/help') ? [] : [{ label: 'Help', path: '/help', icon: 'help' }])].map(n => <Link key={n.path} to={n.path} className="btn block" style={{ justifyContent: 'flex-start' }} onClick={() => setMenu(null)}><Ic n={n.icon} />{t(n.label)}</Link>)}</div></Modal>}
      {a11y && <AccessibilityPanel onClose={() => setA11y(false)} />}
      {offerTour && !ui.tourOpen && <Modal title="Welcome — take a quick tour?" onClose={() => { setUi({ onboarded: { ...ui.onboarded, [p.id]: true } }); setOfferTour(false); }} footer={<><button className="btn" onClick={() => { setUi({ onboarded: { ...ui.onboarded, [p.id]: true } }); setOfferTour(false); }}>Skip for now</button><button className="btn primary" onClick={() => { setUi({ onboarded: { ...ui.onboarded, [p.id]: true }, tourOpen: true }); setOfferTour(false); }}>Start 6-step tour</button></>}>
        <div className="hero-img" style={{ padding: '1rem', marginBottom: '1rem' }}><b>You are viewing the platform as {p.name}</b><br /><span className="small muted">{roleMeta[p.role].label} · {p.scope}</span></div>
        <p>A short tour shows your dashboard, the main tasks for your role, how to create or update a record, how to check progress, and where to find help. You can replay it any time from your profile menu or the Help page.</p>
      </Modal>}
      {ui.tourOpen && <Tour role={p.role} onClose={() => setUi({ tourOpen: false })} />}
      <ToastHost />
    </div>
  );
}

function PageCrumbs({ path, p, t }: { path: string; p: Persona; t: (s: string) => string }) {
  const seg = path.split('/').filter(Boolean);
  if (!seg.length) return null;
  const items: { label: string; to?: string }[] = [{ label: t('Home'), to: '/' }, { label: crumbLabel(path, p, t), to: seg.length > 1 ? '/' + seg[0] : undefined }];
  if (seg[1]) items.push({ label: seg[1] });
  if (seg[2]) { items[2].to = '/' + seg[0] + '/' + seg[1]; items.push({ label: seg[2] === 'assess' ? 'Household assessment' : seg[2] }); }
  return <nav className="crumbs" aria-label="Breadcrumb">{items.map((c, i) => <span key={i} className="row gap-s">{i > 0 && <span aria-hidden="true">/</span>}{c.to && i < items.length - 1 ? <Link to={c.to}>{c.label}</Link> : <span aria-current={i === items.length - 1 ? 'page' : undefined}>{c.label}</span>}</span>)}</nav>;
}

function RoleMenu({ onPick }: { onPick: () => void }) {
  const ui = useUi(); const go = useNavigate(); const cur = personas.find(x => x.id === ui.personaId)!;
  const roles = Object.keys(roleMeta) as RoleId[];
  const pick = (id: string) => { setUi({ personaId: id, scope: 'all' }); onPick(); go('/'); };
  return (
    <div className="menu" role="menu" style={{ minWidth: '22rem', maxHeight: '75vh', overflow: 'auto' }}>
      <div style={{ padding: '.4rem .65rem' }}><b>Demo Role Switcher</b><br /><span className="xs muted">For reviewers only. In production an authorised administrator assigns roles — users cannot choose them.</span></div>
      {roles.map(r => { const ps = personas.filter(x => x.role === r); return (
        <div key={r}><div className="xs muted bold" style={{ padding: '.45rem .65rem .1rem' }}>{roleMeta[r].label}</div>
          {ps.map(x => <button key={x.id} className={`mi ${x.id === cur.id ? 'on' : ''}`} role="menuitem" onClick={() => pick(x.id)}><span className="avatar" style={{ width: '1.8rem', height: '1.8rem', fontSize: '.7rem' }}>{x.initials}</span><span><span className="small bold">{x.name}</span><br /><span className="xs muted">{x.title}</span></span></button>)}</div>); })}
    </div>
  );
}
