import { DEMO_TODAY } from './data/ref';

const d0 = (iso: string) => new Date(iso.slice(0, 10) + 'T00:00:00Z');
export const addDays = (iso: string, n: number) => new Date(d0(iso).getTime() + n * 86400000).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((d0(b).getTime() - d0(a).getTime()) / 86400000);
export const today = () => DEMO_TODAY;
export const nowIso = () => DEMO_TODAY + 'T' + new Date().toTimeString().slice(0, 5);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function fmtDate(iso?: string) {
  if (!iso) return '—';
  const d = d0(iso);
  return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
export function fmtDT(iso?: string) {
  if (!iso) return '—';
  return fmtDate(iso) + (iso.length > 10 ? ', ' + iso.slice(11, 16) : '');
}
export const ageMonths = (dob: string) => Math.floor(daysBetween(dob, DEMO_TODAY) / 30.4375);
export function ageText(dob: string) {
  const m = ageMonths(dob);
  return m < 24 ? `${m} months` : `${Math.floor(m / 12)} yr ${m % 12} mo`;
}
export const inr = (n: number) => '₹' + n.toLocaleString('en-IN');
export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
export function dmyToIso(s: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s.trim());
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(iso + 'T00:00:00Z');
  return isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso ? null : iso;
}
export const uniq = <T,>(a: T[]) => Array.from(new Set(a));
export const groupCount = <T,>(arr: T[], key: (t: T) => string) => {
  const m: Record<string, number> = {};
  arr.forEach(x => { const k = key(x); m[k] = (m[k] || 0) + 1; });
  return m;
};
export function expectedWeight(m: number) { return 3.3 + 1.79 * Math.sqrt(Math.max(m, 0)); }
export function expectedHeight(m: number) { return 50 + 7.4 * Math.sqrt(Math.max(m, 0)); }
