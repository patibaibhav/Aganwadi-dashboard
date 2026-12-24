import { Fragment, createContext, useContext, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle, Baby, BarChart3, Bell, BookOpen, Building2, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Clock, Download, FileText, Gift, HelpCircle,
  Home, Inbox, Info, Map as MapIcon, Search, ShieldCheck, Truck, Upload, Users, Workflow, X, ArrowUpDown, WifiOff,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DocStatus, EligStatus, Flag, Intervention, Priority, TLEvent } from './types';
import { STAGES, eligHelp, eligLabel, flagLabel } from './data/ref';
import { fmtDT } from './util';
import { useUi } from './store';

export const iconMap: Record<string, typeof Home> = { home: Home, baby: Baby, house: Home, list: ClipboardList, workflow: Workflow, map: MapIcon, book: BookOpen, bell: Bell, help: HelpCircle, building: Building2, check: CheckCircle2, alert: AlertTriangle, search: Search, file: FileText, users: Users, upload: Upload, shield: ShieldCheck, chart: BarChart3, inbox: Inbox, truck: Truck, gift: Gift, clock: Clock };
export const Ic = ({ n, size = 20 }: { n: string; size?: number }) => { const C = iconMap[n] ?? Home; return <C size={size} aria-hidden="true" />; };

export function Logo({ size = 40, light = false }: { size?: number; light?: boolean }) {
  const a = light ? '#C7D2FE' : '#3B5BDB', b = light ? '#fff' : '#1E2A5A', c = '#F5A524';
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Integrated Anganwadi and Household Welfare logo">
      <circle cx="24" cy="24" r="22" fill={a} opacity=".16" />
      <path d="M8 27c0-9 7-15 16-15s16 6 16 15" fill="none" stroke={a} strokeWidth="3" strokeLinecap="round" />
      <circle cx="24" cy="17" r="4.2" fill={c} />
      <path d="M24 22c-5 0-8 3.2-8 7.5V35h16v-5.5c0-4.300-3-7.500-8-7.500z" fill={b} />
      <circle cx="12.500" cy="30" r="2.800" fill={a} /><path d="M7 38v-2.500a5.500 5.500 0 0 1 11 0V38z" fill={a} />
      <circle cx="35.500" cy="30" r="2.800" fill={a} /><path d="M30 38v-2.500a5.500 5.500 0 0 1 11 0V38z" fill={a} />
      <path d="M6 41h36" stroke={b} strokeWidth="2.500" strokeLinecap="round" opacity=".6" />
    </svg>
  );
}

// ---------- badges ----------
export type Tone = 'ok' | 'warn' | 'crit' | 'info' | 'prim' | 'neutral' | 'outline';
export const Badge = ({ tone = 'neutral', icon, children, title }: { tone?: Tone; icon?: ReactNode; children: ReactNode; title?: string }) => <span className={`badge ${tone}`} title={title}>{icon}{children}</span>;
export const PriorityBadge = ({ p, urgent }: { p: Priority; urgent?: boolean }) => (
  <Badge tone={p === 'urgent' ? 'crit' : p === 'high' ? 'warn' : p === 'medium' ? 'info' : 'neutral'} icon={p === 'urgent' || p === 'high' ? <AlertTriangle size={12} /> : undefined}>{urgent ? 'Urgent · immediate' : p[0].toUpperCase() + p.slice(1)}</Badge>
);
export const FlagBadge = ({ f }: { f?: Flag }) => (f ? <Badge tone={f === 'not_eligible' || f === 'returned' || f === 'reopened' || f === 'escalated' ? 'crit' : 'warn'} icon={<AlertTriangle size={12} />}>{flagLabel[f]}</Badge> : null);
export const StageBadge = ({ i }: { i: Intervention }) => {
  const closed = i.stage >= 13; const st = STAGES.find(s => s.n === i.stage)!;
  return <Badge tone={closed ? 'ok' : i.flag === 'not_eligible' ? 'neutral' : 'prim'} icon={closed ? <Check size={12} /> : <span className="xs">{i.stage}/13</span>}>{closed ? 'Verified closure' : st.label}</Badge>;
};
export const EligBadge = ({ s }: { s: EligStatus }) => {
  const tone: Tone = s === 'verified_eligible' || s === 'approved' || s === 'received' ? 'ok' : s === 'verified_not_eligible' ? 'crit' : s === 'unknown' || s === 'missing_info' || s === 'revalidation' ? 'warn' : 'info';
  return <Badge tone={tone} title={eligHelp[s]}>{eligLabel[s]}</Badge>;
};
export const DocBadge = ({ s }: { s: DocStatus }) => {
  const m: Record<DocStatus, [Tone, string]> = { available: ['info', 'Available'], missing: ['crit', 'Missing'], review: ['warn', 'Review required'], expired: ['warn', 'Expired / update required'], verified: ['ok', 'Verified'], na: ['neutral', 'Not applicable'] };
  return <Badge tone={m[s][0]} icon={s === 'verified' ? <Check size={12} /> : s === 'missing' ? <X size={12} /> : s === 'review' || s === 'expired' ? <AlertTriangle size={12} /> : undefined}>{m[s][1]}</Badge>;
};
export const Source = ({ kind }: { kind: 'documented' | 'unconfirmed' | 'local' | 'dept' | 'unverified' | 'mock' }) => {
  const m = { documented: ['Mock Poshan Tracker import (documented field)', 'prim'], unconfirmed: ['Field availability unconfirmed', 'warn'], local: ['Locally collected', 'info'], dept: ['From another department', 'info'], unverified: ['Verification required', 'warn'], mock: ['Mock import — not a live connection', 'warn'] } as const;
  return <Badge tone={m[kind][1] as Tone} icon={<Info size={11} />}>{m[kind][0]}</Badge>;
};

// ---------- tooltips ----------
export function InfoTip({ title, children, source, updated, verifier }: { title?: string; children: ReactNode; source?: string; updated?: string; verifier?: string }) {
  const [open, setOpen] = useState(false); const id = useId(); const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (!open) return; const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); }; const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false); document.addEventListener('mousedown', h); document.addEventListener('keydown', k); return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k); }; }, [open]);
  return (
    <span className="tip" ref={ref} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" className="tipbtn" aria-expanded={open} aria-describedby={open ? id : undefined} aria-label={`More information${title ? ': ' + title : ''}`} onClick={e => { e.stopPropagation(); setOpen(o => !o); }} onFocus={() => setOpen(true)} onBlur={e => { if (!ref.current?.contains(e.relatedTarget as Node)) setOpen(false); }}>i</button>
      {open && (
        <span className="tippop" role="tooltip" id={id}>
          {title && <b>{title}</b>}{children}
          {(source || updated || verifier) && <dl>{source && <><dt>Source</dt><dd>{source}</dd></>}{updated && <><dt>Updated</dt><dd>{updated}</dd></>}{verifier && <><dt>Verified by</dt><dd>{verifier}</dd></>}</dl>}
        </span>
      )}
    </span>
  );
}

// ---------- layout bits ----------
export const PageHead = ({ title, sub, actions }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode }) => (
  <div className="page-h"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{actions && <div className="row wrap">{actions}</div>}</div>
);
export const Card = ({ children, className = '', onClick, title, right, tip }: { children: ReactNode; className?: string; onClick?: () => void; title?: ReactNode; right?: ReactNode; tip?: ReactNode }) => (
  <section className={`card ${className} ${onClick ? 'link' : ''}`} onClick={onClick} onKeyDown={onClick ? e => (e.key === 'Enter' ? onClick() : undefined) : undefined} tabIndex={onClick ? 0 : undefined} role={onClick ? 'link' : undefined}>
    {(title || right) && <div className="sec-h"><h2 className="row" style={{ gap: '.4rem' }}>{title}{typeof tip === 'string' ? <InfoTip>{tip}</InfoTip> : tip}</h2>{right}</div>}
    {children}
  </section>
);
export function Stat({ n, label, sub, tip, onClick, tone, icon }: { n: ReactNode; label: string; sub?: string; tip?: ReactNode; onClick?: () => void; tone?: Tone; icon?: ReactNode }) {
  const col = tone === 'crit' ? 'var(--crit)' : tone === 'warn' ? 'var(--warn)' : tone === 'ok' ? 'var(--ok)' : undefined;
  return (
    <div className={`stat ${onClick ? 'clk' : ''}`} onClick={onClick} onKeyDown={onClick ? e => e.key === 'Enter' && onClick() : undefined} tabIndex={onClick ? 0 : undefined} role={onClick ? 'button' : undefined}>
      <span className="l">{icon}{label}{tip && <InfoTip title={label}>{tip}</InfoTip>}</span>
      <span className="n" style={{ color: col }}>{n}</span>{sub && <span className="s">{sub}</span>}
    </div>
  );
}
export const Progress = ({ v, tone, label }: { v: number; tone?: 'warn' | 'crit' | 'ok'; label?: string }) => (
  <div className={`prog ${tone ?? ''}`} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? 'Progress'}><i style={{ width: `${Math.max(0, Math.min(100, v))}%` }} /></div>
);
export function Callout({ tone = 'info', children, icon }: { tone?: 'info' | 'warn' | 'crit' | 'ok'; children: ReactNode; icon?: ReactNode }) {
  const I = tone === 'warn' ? AlertTriangle : tone === 'crit' ? AlertTriangle : tone === 'ok' ? CheckCircle2 : Info;
  return <div className={`callout ${tone}`} role={tone === 'crit' ? 'alert' : undefined}>{icon ?? <I size={18} aria-hidden="true" />}<div>{children}</div></div>;
}
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <svg className="ill" viewBox="0 0 160 110" aria-hidden="true"><rect x="10" y="62" width="140" height="38" rx="10" fill="var(--sage)" /><circle cx="80" cy="42" r="22" fill="var(--mint)" stroke="var(--primary)" strokeWidth="3" /><path d="M70 42l7 7 14-15" fill="none" stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><circle cx="28" cy="30" r="5" fill="#E7A93B" /><circle cx="136" cy="22" r="4" fill="var(--primary)" opacity=".5" /></svg>
      <b style={{ color: 'var(--text)' }}>{title}</b>{children && <p className="small">{children}</p>}{action}
    </div>
  );
}
export const Skel = ({ h = 16, w = '100%' }: { h?: number; w?: string }) => <div className="skel" style={{ height: h, width: w }} aria-hidden="true" />;
export function useLoading(ms = 350) { const [l, setL] = useState(true); useEffect(() => { const t = setTimeout(() => setL(false), ms); return () => clearTimeout(t); }, []); return l; }
export const PageSkeleton = () => <div className="col" role="status" aria-label="Loading"><Skel h={34} w="40%" /><div className="grid g4"><Skel h={90} /><Skel h={90} /><Skel h={90} /><Skel h={90} /></div><Skel h={260} /></div>;
export function Reveal({ children }: { children: ReactNode }) {
  const r = useRef<HTMLDivElement>(null); const [on, setOn] = useState(false);
  useEffect(() => { const el = r.current; if (!el) return; const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); o.disconnect(); } }, { threshold: 0.05 }); o.observe(el); return () => o.disconnect(); }, []);
  return <div ref={r} className={`reveal ${on ? 'in' : ''}`}>{children}</div>;
}
export function Crumbs({ items }: { items: { label: string; to?: string }[] }) {
  return <nav className="crumbs" aria-label="Breadcrumb">{items.map((c, i) => <span key={i} className="row gap-s">{i > 0 && <ChevronRight size={13} aria-hidden="true" />}{c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}</span>)}</nav>;
}
export function Accordion({ title, children, defaultOpen = false, right }: { title: ReactNode; children: ReactNode; defaultOpen?: boolean; right?: ReactNode }) {
  const [o, setO] = useState(defaultOpen);
  return <div className={`acc ${o ? 'open' : ''}`}><button aria-expanded={o} onClick={() => setO(!o)}><span>{title}</span><span className="row">{right}<ChevronDown className="chev" size={18} /></span></button><div className="body"><div><div className="inner">{children}</div></div></div></div>;
}
export function Tabs({ tabs, value, onChange }: { tabs: { id: string; label: string; badge?: ReactNode }[]; value: string; onChange: (v: string) => void }) {
  const onKey = (e: React.KeyboardEvent) => { const i = tabs.findIndex(t => t.id === value); if (e.key === 'ArrowRight') onChange(tabs[(i + 1) % tabs.length].id); if (e.key === 'ArrowLeft') onChange(tabs[(i - 1 + tabs.length) % tabs.length].id); };
  return <div className="tabs" role="tablist" onKeyDown={onKey}>{tabs.map(t => <button key={t.id} role="tab" id={`tab-${t.id}`} aria-selected={t.id === value} aria-controls={`panel-${t.id}`} tabIndex={t.id === value ? 0 : -1} className="tab" onClick={() => onChange(t.id)}>{t.label}{t.badge}</button>)}</div>;
}
export const TabPanel = ({ id, children }: { id: string; children: ReactNode }) => <div role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} className="tabpanel">{children}</div>;

// ---------- modal / drawer ----------
export function Modal({ title, onClose, children, footer, wide }: { title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null; const el = ref.current;
    el?.querySelector<HTMLElement>('input,select,textarea,button.primary,button')?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && el) { const f = Array.from(el.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input,select,textarea,[tabindex]:not([tabindex="-1"])')); if (!f.length) return; const first = f[0], last = f[f.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
    };
    document.addEventListener('keydown', k); const ov = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ov; prev?.focus?.(); };
  }, []);
  return (
    <div className="scrim" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : 'Dialog'} ref={ref}>
        <div className="modal-h"><h2>{title}</h2><button className="iconbtn" onClick={onClose} aria-label="Close dialog"><X size={20} /></button></div>
        <div className="modal-b">{children}</div>{footer && <div className="modal-f">{footer}</div>}
      </div>
    </div>
  );
}
export function Drawer({ title, onClose, children }: { title: ReactNode; onClose: () => void; children: ReactNode }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k); }, []);
  return (<><div className="scrim" style={{ placeItems: 'stretch' }} onMouseDown={onClose} /><aside className="drawer" role="dialog" aria-modal="true" aria-label="Details"><div className="modal-h"><h2>{title}</h2><button className="iconbtn" onClick={onClose} aria-label="Close panel"><X size={20} /></button></div><div className="modal-b">{children}</div></aside></>);
}
export function SuccessModal({ title, text, onClose, actions }: { title: string; text: ReactNode; onClose: () => void; actions?: ReactNode }) {
  return (
    <Modal title="Done" onClose={onClose} footer={<>{actions}<button className="btn primary" onClick={onClose}>OK</button></>}>
      <div className="success-pop" role="status"><div className="checkc"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.500l4.500 4.500L19 7" /></svg></div><h2>{title}</h2><p className="muted">{text}</p></div>
    </Modal>
  );
}
export function Confirm({ title, text, onYes, onNo, yes = 'Yes, continue' }: { title: string; text: ReactNode; onYes: () => void; onNo: () => void; yes?: string }) {
  return <Modal title={title} onClose={onNo} footer={<><button className="btn" onClick={onNo}>Cancel</button><button className="btn primary" onClick={onYes}>{yes}</button></>}><p>{text}</p></Modal>;
}

// ---------- toasts ----------
interface T { id: number; msg: string; err?: boolean }
let toasts: T[] = []; const tsubs = new Set<() => void>(); let tid = 0;
export function toast(msg: string, err = false) { const t = { id: ++tid, msg, err }; toasts = [...toasts, t]; tsubs.forEach(f => f()); setTimeout(() => { toasts = toasts.filter(x => x.id !== t.id); tsubs.forEach(f => f()); }, 4200); }
export function ToastHost() {
  const ts = useSyncExternalStore(f => { tsubs.add(f); return () => tsubs.delete(f); }, () => toasts);
  return <div className="toasts" aria-live="polite">{ts.map(t => <div key={t.id} className={`toast ${t.err ? 'err' : ''}`} role="status">{t.err ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}{t.msg}</div>)}</div>;
}

// ---------- forms ----------
export function Field({ label, required, hint, error, children, tip, htmlFor }: { label: string; required?: boolean; hint?: string; error?: string; children: ReactNode; tip?: ReactNode; htmlFor?: string }) {
  return (
    <div className="field">
      <label htmlFor={htmlFor} className="row" style={{ gap: '.35rem' }}>{label}{required ? <span className="req" aria-hidden="true">*</span> : <span className="muted xs" style={{ fontWeight: 400 }}>(optional)</span>}{required && <span className="sr">required</span>}{tip}</label>
      {children}{hint && !error && <span className="hint" id={htmlFor ? htmlFor + '-h' : undefined}>{hint}</span>}{error && <span className="err" role="alert" id={htmlFor ? htmlFor + '-e' : undefined}><AlertTriangle size={14} />{error}</span>}
    </div>
  );
}
export function TextField({ id, label, value, onChange, required, hint, error, placeholder, type = 'text', inputMode, tip, onBlur, maxLength }: { id: string; label: string; value: string; onChange: (v: string) => void; required?: boolean; hint?: string; error?: string; placeholder?: string; type?: string; inputMode?: 'numeric' | 'text' | 'tel'; tip?: ReactNode; onBlur?: () => void; maxLength?: number }) {
  return <Field label={label} htmlFor={id} required={required} hint={hint} error={error} tip={tip}><input id={id} type={type} inputMode={inputMode} value={value} placeholder={placeholder} maxLength={maxLength} onChange={e => onChange(e.target.value)} onBlur={onBlur} aria-invalid={!!error} aria-describedby={error ? id + '-e' : hint ? id + '-h' : undefined} aria-required={required} /></Field>;
}
export function Radios({ name, value, onChange, options, label, tip, required }: { name: string; value?: string; onChange: (v: string) => void; options: [string, string][]; label: string; tip?: ReactNode; required?: boolean }) {
  return (
    <fieldset style={{ border: 0, padding: 0, margin: '0 0 1rem' }}>
      <legend className="lbl row" style={{ marginBottom: '.4rem', gap: '.35rem', padding: 0 }}>{label}{required && <span className="req">*</span>}{tip}</legend>
      <div className="opts">{options.map(([v, l]) => <label key={v} className={`chk ${value === v ? 'on' : ''}`}><input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} /><span>{l}</span></label>)}</div>
    </fieldset>
  );
}

// ---------- timeline & stepper ----------
export function Timeline({ events, privacy }: { events: TLEvent[]; privacy?: boolean }) {
  const ev = [...events].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <ol className="tl">{ev.map((e, i) => (
      <li key={i} className={e.kind}>
        <div className="row wrap" style={{ gap: '.4rem' }}><b className="small">{privacy ? (e.role === 'Guardian' ? 'You' : e.role === 'System' ? 'System' : 'Department') : e.actor}</b>{!privacy && <Badge tone="outline">{e.role}</Badge>}<span className="muted xs">{fmtDT(e.at)}</span></div>
        <div className="small">{e.text}</div>{e.evidence && !privacy && <span className="src">Evidence ref: {e.evidence}</span>}
      </li>))}
    </ol>
  );
}
export function Stepper({ i, plain }: { i: Intervention; plain?: boolean }) {
  return (
    <div className="stepper" role="list" aria-label="Case lifecycle">{STAGES.map(s => {
      const done = i.stage > s.n || (i.stage === 13 && s.n === 13) || (s.n === 9 && i.stage > 9); const cur = i.stage === s.n && i.stage < 13;
      return <div key={s.n} role="listitem" className={`stp ${done ? 'done' : ''} ${cur ? 'cur' : ''} ${cur && i.flag && i.flag !== 'escalated' ? 'issue' : ''}`} aria-current={cur ? 'step' : undefined}>
        <span className="dot">{done ? <Check size={14} /> : s.n}</span>
        <span className="lb">{plain ? s.plain : s.label}{cur && <span className="sr"> (current step)</span>}{done && <span className="sr"> (completed)</span>}{cur && i.flag && <span className="muted xs"> — {flagLabel[i.flag]}</span>}</span>
      </div>;
    })}</div>
  );
}

// ---------- data table ----------
export interface Col<T> { key: string; header: string; render: (r: T) => ReactNode; sort?: (r: T) => string | number; exp?: (r: T) => string; mobile?: boolean; tip?: ReactNode }
export function DataTable<T>({ rows, cols, rowKey, onRow, search, filters, pageSize = 10, exportName, canExport, selectable, bulk, emptyTitle = 'Nothing to show', emptyText, mobileTitle, initialSort }: {
  rows: T[]; cols: Col<T>[]; rowKey: (r: T) => string; onRow?: (r: T) => void; search?: (r: T) => string; filters?: ReactNode; pageSize?: number; exportName?: string; canExport?: boolean;
  selectable?: boolean; bulk?: (sel: T[]) => ReactNode; emptyTitle?: string; emptyText?: ReactNode; mobileTitle?: (r: T) => ReactNode; initialSort?: { key: string; dir: 1 | -1 };
}) {
  const [q, setQ] = useState(''); const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(initialSort ?? null); const [page, setPage] = useState(0); const [sel, setSel] = useState<string[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const filtered = useMemo(() => {
    let r = rows; if (q && search) { const ql = q.toLowerCase(); r = r.filter(x => search(x).toLowerCase().includes(ql)); }
    if (sort) { const c = cols.find(x => x.key === sort.key); if (c?.sort) r = [...r].sort((a, b) => { const x = c.sort!(a), y = c.sort!(b); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir; }); }
    return r;
  }, [rows, q, sort, cols, search]);
  useEffect(() => setPage(0), [q, rows.length, sort]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize)); const cur = Math.min(page, pages - 1); const view = filtered.slice(cur * pageSize, cur * pageSize + pageSize);
  const selRows = rows.filter(r => sel.includes(rowKey(r)));
  const doExport = () => {
    const head = cols.map(c => c.header); const lines = filtered.map(r => cols.map(c => `"${(c.exp ? c.exp(r) : c.sort ? String(c.sort(r)) : '').replace(/"/g, '""')}"`).join(','));
    const url = URL.createObjectURL(new Blob([head.join(',') + '\n' + lines.join('\n')], { type: 'text/csv' })); const a = document.createElement('a'); a.href = url; a.download = (exportName ?? 'export') + '-demo.csv'; a.click(); URL.revokeObjectURL(url);
    toast('Export simulated: fictional demo data downloaded as CSV.');
  };
  return (
    <div>
      <div className="toolbar">
        {search && <div className="search"><Search size={16} aria-hidden="true" /><input type="search" aria-label="Search this table" placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} /></div>}
        {filters}
        {canExport && <button className="btn sm" onClick={doExport}><Download size={15} />Export</button>}
        {selectable && selRows.length > 0 && <span className="row"><Badge tone="prim">{selRows.length} selected</Badge>{bulk?.(selRows)}</span>}
      </div>
      {filtered.length === 0 ? <Empty title={emptyTitle}>{emptyText ?? 'Try clearing the search or filters.'}</Empty> : (<>
        <div className="tw resp"><table>
          <thead><tr>{selectable && <th style={{ width: 36 }}><input type="checkbox" aria-label="Select all on this page" checked={view.length > 0 && view.every(r => sel.includes(rowKey(r)))} onChange={e => setSel(e.target.checked ? Array.from(new Set([...sel, ...view.map(rowKey)])) : sel.filter(k => !view.some(r => rowKey(r) === k)))} /></th>}
            {cols.map(c => <th key={c.key} aria-sort={sort?.key === c.key ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>{c.sort ? <button onClick={() => setSort(s => (s?.key === c.key ? { key: c.key, dir: (s.dir * -1) as 1 | -1 } : { key: c.key, dir: 1 }))}>{c.header}<ArrowUpDown size={12} aria-hidden="true" /></button> : c.header}{c.tip && <> <InfoTip title={c.header}>{c.tip}</InfoTip></>}</th>)}</tr></thead>
          <tbody>{view.map(r => (
            <tr key={rowKey(r)} className={`${onRow ? 'click' : ''} ${sel.includes(rowKey(r)) ? 'sel' : ''}`} onClick={() => onRow?.(r)} tabIndex={onRow ? 0 : undefined} onKeyDown={onRow ? e => e.key === 'Enter' && onRow(r) : undefined}>
              {selectable && <td onClick={e => e.stopPropagation()}><input type="checkbox" aria-label="Select row" checked={sel.includes(rowKey(r))} onChange={e => setSel(e.target.checked ? [...sel, rowKey(r)] : sel.filter(k => k !== rowKey(r)))} /></td>}
              {cols.map(c => <td key={c.key}>{c.render(r)}</td>)}</tr>))}</tbody>
        </table></div>
        <div className="mcards">{view.map(r => { const k = rowKey(r); const o = open === k; return (
          <div className="mcard" key={k}>
            <div className="row between" onClick={() => (onRow ? onRow(r) : setOpen(o ? null : k))} style={{ cursor: 'pointer' }}><div className="grow bold">{mobileTitle ? mobileTitle(r) : cols[0].render(r)}</div><ChevronRight size={18} /></div>
            <dl className="kv mt-s">{cols.slice(1, o ? 20 : 4).map(c => <Fragment key={c.key}><dt>{c.header}</dt><dd>{c.render(r)}</dd></Fragment>)}</dl>
            {cols.length > 4 && <button className="btn sm ghost" onClick={() => setOpen(o ? null : k)}>{o ? 'Show less' : 'Show more'}</button>}
          </div>); })}</div>
        <div className="pager"><span className="muted small">{filtered.length} result{filtered.length === 1 ? '' : 's'} · page {cur + 1} of {pages}</span>
          <span className="row"><button className="btn sm" disabled={cur === 0} onClick={() => setPage(cur - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button><button className="btn sm" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} aria-label="Next page"><ChevronRight size={16} /></button></span></div>
      </>)}
    </div>
  );
}

// ---------- charts ----------
export const PAL = { teal: 'var(--primary)', blue: '#2F6FEB', amber: '#E59A12', red: '#D9392B', green: '#1E9E5A', grey: '#98A2B3', ink: 'var(--text)' };
function useAnim() { return !useUi().prefs.motion; }
function ChartShell({ title, sub, tip, children, legend, data, cols, source, height }: { height?: number; title: string; sub?: string; tip?: ReactNode; children: ReactNode; legend?: { name: string; color: string }[]; data: Record<string, string | number>[]; cols: string[]; source?: string }) {
  return (
    <Card title={title} tip={tip}>
      {sub && <p className="small muted" style={{ marginTop: '-.4rem', marginBottom: '.5rem' }}>{sub}</p>}
      <div className="chart-wrap" style={height ? { height } : undefined} role="img" aria-label={`${title}. ${data.slice(0, 8).map(d => cols.map(c => d[c]).join(' ')).join('; ')}`}>{children}</div>
      {legend && <div className="legend">{legend.map(l => <span key={l.name}><i style={{ background: l.color }} />{l.name}</span>)}</div>}
      <details className="data"><summary>View data table</summary><table><thead><tr>{cols.map(c => <th key={c}>{c}</th>)}</tr></thead><tbody>{data.map((d, i) => <tr key={i}>{cols.map(c => <td key={c}>{d[c]}</td>)}</tr>)}</tbody></table></details>
      {source && <p className="xs muted mt-s">Source: {source}</p>}
    </Card>
  );
}
const axisStyle = { fontSize: 12, fill: 'var(--text2)' };
// One-line category label with ellipsis; full text on hover. Keeps horizontal charts uncluttered.
function CatTick({ x, y, payload, max = 20 }: { x?: number; y?: number; payload?: { value: string }; max?: number }) {
  const v = String(payload?.value ?? ''); const short = v.length > max ? v.slice(0, max - 1).trimEnd() + '…' : v;
  return <g transform={`translate(${x},${y})`}><title>{v}</title><text x={-6} y={0} dy={4} textAnchor="end" fontSize={12} fill="var(--text2)">{short}</text></g>;
}
const rowH = (n: number) => Math.max(240, n * 38 + 56);
export function Donut({ title, data, onSlice, tip, source, sub }: { title: string; data: { name: string; value: number; color: string }[]; onSlice?: (name: string) => void; tip?: ReactNode; source?: string; sub?: string }) {
  const anim = useAnim(); const total = data.reduce((a, b) => a + b.value, 0);
  return (
    <ChartShell title={title} sub={sub} tip={tip} source={source} legend={data.map(d => ({ name: `${d.name} (${d.value})`, color: d.color }))} data={data.map(d => ({ Status: d.name, Count: d.value, Share: total ? Math.round(d.value / total * 100) + '%' : '0%' }))} cols={['Status', 'Count', 'Share']}>
      <ResponsiveContainer><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="86%" paddingAngle={2} isAnimationActive={anim} onClick={(d: { name?: string }) => d.name && onSlice?.(d.name)} style={{ cursor: onSlice ? 'pointer' : 'default' }}>{data.map(d => <Cell key={d.name} fill={d.color} stroke="var(--card)" />)}</Pie><Tooltip formatter={(v, n) => [`${v} (${total ? Math.round(Number(v) / total * 100) : 0}%)`, String(n)]} /><text x="50%" y="48%" textAnchor="middle" style={{ fontSize: 26, fontWeight: 700, fill: 'var(--text)' }}>{total}</text><text x="50%" y="58%" textAnchor="middle" style={{ fontSize: 12, fill: 'var(--text2)' }}>total</text></PieChart></ResponsiveContainer>
    </ChartShell>
  );
}
export function HBar({ title, data, unit = '', max, onBar, color = PAL.teal, tip, source, sub, xLabel }: { title: string; data: { name: string; value: number }[]; unit?: string; max?: number; onBar?: (n: string) => void; color?: string; tip?: ReactNode; source?: string; sub?: string; xLabel?: string }) {
  const anim = useAnim();
  return (
    <ChartShell title={title} sub={sub} tip={tip} source={source} data={data.map(d => ({ Name: d.name, Value: d.value + unit }))} cols={['Name', 'Value']} legend={[{ name: xLabel ?? `Value${unit ? ' (' + unit + ')' : ''}`, color }]} height={rowH(data.length)}>
      <ResponsiveContainer><BarChart data={data} layout="vertical" margin={{ left: 10, right: 24 }}><CartesianGrid horizontal={false} stroke="var(--border)" /><XAxis type="number" domain={[0, max ?? 'auto']} tick={axisStyle} unit={unit} /><YAxis type="category" dataKey="name" width={130} tick={<CatTick />} interval={0} /><Tooltip formatter={(v) => String(v) + unit} cursor={{ fill: 'var(--mint)' }} /><Bar dataKey="value" fill={color} radius={[0, 6, 6, 0]} isAnimationActive={anim} label={{ position: 'right', fontSize: 12, fill: 'var(--text)' }} onClick={(d: { name?: string }) => d.name && onBar?.(d.name)} style={{ cursor: onBar ? 'pointer' : 'default' }} /></BarChart></ResponsiveContainer>
    </ChartShell>
  );
}
export function Stacked({ title, data, keys, onBar, tip, source, sub, horizontal }: { title: string; data: Record<string, string | number>[]; keys: { key: string; color: string }[]; onBar?: (name: string, key: string) => void; tip?: ReactNode; source?: string; sub?: string; horizontal?: boolean }) {
  const anim = useAnim();
  return (
    <ChartShell title={title} sub={sub} tip={tip} source={source} data={data} cols={['name', ...keys.map(k => k.key)]} legend={keys.map(k => ({ name: k.key, color: k.color }))} height={horizontal ? rowH(data.length) : undefined}>
      <ResponsiveContainer><BarChart data={data} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ left: horizontal ? 10 : 0, right: 12 }}><CartesianGrid vertical={!horizontal} horizontal={!!horizontal ? false : true} stroke="var(--border)" />{horizontal ? <><XAxis type="number" tick={axisStyle} allowDecimals={false} /><YAxis type="category" dataKey="name" width={130} tick={<CatTick />} interval={0} /></> : <><XAxis dataKey="name" tick={axisStyle} /><YAxis tick={axisStyle} allowDecimals={false} /></>}<Tooltip cursor={{ fill: 'var(--mint)' }} /><Legend wrapperStyle={{ display: 'none' }} />{keys.map(k => <Bar key={k.key} dataKey={k.key} stackId="a" fill={k.color} isAnimationActive={anim} onClick={(d: { name?: string }) => d.name && onBar?.(d.name, k.key)} style={{ cursor: onBar ? 'pointer' : 'default' }} />)}</BarChart></ResponsiveContainer>
    </ChartShell>
  );
}
export function Trend({ title, data, lines, unit = '', tip, source, sub, yLabel }: { title: string; data: Record<string, string | number>[]; lines: { key: string; color: string; dash?: boolean }[]; unit?: string; tip?: ReactNode; source?: string; sub?: string; yLabel?: string }) {
  const anim = useAnim();
  return (
    <ChartShell title={title} sub={sub} tip={tip} source={source} data={data} cols={['name', ...lines.map(l => l.key)]} legend={lines.map(l => ({ name: l.key, color: l.color }))}>
      <ResponsiveContainer><LineChart data={data} margin={{ left: 0, right: 16, top: 8 }}><CartesianGrid stroke="var(--border)" /><XAxis dataKey="name" tick={axisStyle} /><YAxis tick={axisStyle} unit={unit} domain={[(m: number) => Math.max(0, Math.floor(m * 0.9)), (m: number) => Math.ceil(m * 1.06)]} label={yLabel ? { value: yLabel, angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: 'var(--text2)' } } : undefined} /><Tooltip />{lines.map(l => <Line key={l.key} type="monotone" dataKey={l.key} stroke={l.color} strokeWidth={l.dash ? 2 : 3} strokeDasharray={l.dash ? '6 5' : undefined} dot={l.dash ? false : { r: 4, fill: l.color, stroke: 'var(--card)', strokeWidth: 2 }} activeDot={{ r: 6 }} isAnimationActive={anim} />)}</LineChart></ResponsiveContainer>
    </ChartShell>
  );
}

// ---------- misc ----------
export function KV({ rows }: { rows: [string, ReactNode][] }) { return <dl className="kv">{rows.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}</dl>; }
export function OfflineBar() { const u = useUi(); return u.offline ? <div className="offline" role="status"><WifiOff size={16} />Offline simulation: changes are saved on this device and will sync when you are back online.</div> : null; }
export const BackLink = ({ to, label = 'Back' }: { to: string; label?: string }) => <Link to={to} className="row small" style={{ marginBottom: '.6rem' }}><ChevronLeft size={16} />{label}</Link>;
export function useGo() { const n = useNavigate(); return n; }
export const Ctx = createContext<null>(null); export const useCtx = () => useContext(Ctx);
export const dueTone = (due: string, today: string): Tone => (due < today ? 'crit' : due <= new Date(Date.parse(today) + 3 * 86400000).toISOString().slice(0, 10) ? 'warn' : 'neutral');
