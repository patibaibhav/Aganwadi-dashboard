import type { RoleId } from './types';
import { useUi } from './store';

export interface NavItem { label: string; path: string; icon: string; mobile?: boolean }
const N = (label: string, path: string, icon: string, mobile = false): NavItem => ({ label, path, icon, mobile });
export const nav: Record<RoleId, NavItem[]> = {
  aww: [N('Home', '/', 'home', true), N('Children', '/children', 'baby', true), N('Households', '/households', 'house'), N('My Tasks', '/tasks', 'list', true), N('Interventions', '/interventions', 'workflow'), N('Visits', '/visits', 'map', true), N('Scheme Guide', '/schemes', 'book'), N('Notifications', '/notifications', 'bell'), N('Help', '/help', 'help')],
  ls: [N('Overview', '/', 'home', true), N('Anganwadi Centres', '/centres', 'building', true), N('Reviews', '/reviews', 'check', true), N('Priority Children', '/priority', 'alert', true), N('Interventions', '/interventions', 'workflow'), N('Field Checks', '/fieldchecks', 'search'), N('Reports', '/reports', 'file')],
  cdpo: [N('Dashboard', '/', 'home', true), N('Centres', '/centres', 'building'), N('Households', '/households', 'house'), N('Approvals', '/approvals', 'check', true), N('Interventions', '/interventions', 'workflow', true), N('Department Coordination', '/coordination', 'users'), N('Reports', '/reports', 'file')],
  dswo: [N('District Overview', '/', 'home', true), N('Data Imports', '/imports', 'upload', true), N('Data Quality', '/quality', 'shield'), N('Projects', '/projects', 'building'), N('Welfare Coverage', '/coverage', 'chart'), N('Interventions', '/interventions', 'workflow', true), N('Audits', '/audits', 'search'), N('Reports', '/reports', 'file')],
  collector: [N('Executive Overview', '/', 'home', true), N('Geographic Analysis', '/geo', 'map', true), N('Department Performance', '/departments', 'chart', true), N('Escalations', '/escalations', 'alert', true), N('Audits', '/audits', 'search'), N('Reports', '/reports', 'file')],
  nodal: [N('Dashboard', '/', 'home', true), N('Incoming Referrals', '/referrals', 'inbox', true), N('Assignments', '/assignments', 'users', true), N('Department Cases', '/interventions', 'workflow', true), N('Escalations', '/escalations', 'alert'), N('Reports', '/reports', 'file')],
  officer: [N('My Work', '/', 'home', true), N('Assigned Cases', '/interventions', 'workflow', true), N('Field Visits', '/visits', 'map', true), N('Verification', '/verification', 'check', true), N('Delivery', '/delivery', 'truck'), N('Scheme Guide', '/schemes', 'book'), N('Notifications', '/notifications', 'bell')],
  auditor: [N('Audit Dashboard', '/', 'home', true), N('Assigned Inspections', '/inspections', 'search', true), N('Findings', '/findings', 'alert', true), N('Corrective Actions', '/actions', 'check', true), N('Audit History', '/history', 'clock')],
  guardian: [N('Home', '/', 'home', true), N('My Children', '/children', 'baby', true), N('Benefits', '/benefits', 'gift', true), N('Applications & Interventions', '/interventions', 'workflow', true), N('Help', '/help', 'help', true)],
  admin: [N('Dashboard', '/', 'home', true), N('Accounts & Roles', '/accounts', 'users', true), N('Master Data', '/master', 'building', true), N('System Health & Config', '/health', 'shield', true), N('Audit Logs', '/logs', 'clock', true)],
};
const or: Record<string, string> = {
  Home: 'ମୂଳପୃଷ୍ଠା', Children: 'ଶିଶୁମାନେ', Households: 'ପରିବାର', 'My Tasks': 'ମୋ କାର୍ଯ୍ୟ', Interventions: 'ସହାୟତା ମାମଲା', Visits: 'ପରିଦର୍ଶନ', 'Scheme Guide': 'ଯୋଜନା ଗାଇଡ୍', Notifications: 'ବିଜ୍ଞପ୍ତି', Help: 'ସହାୟତା',
  Overview: 'ସମୀକ୍ଷା', 'Anganwadi Centres': 'ଅଙ୍ଗନୱାଡ଼ି କେନ୍ଦ୍ର', Reviews: 'ଯାଞ୍ଚ', 'Priority Children': 'ପ୍ରାଥମିକତା ଶିଶୁ', 'Field Checks': 'କ୍ଷେତ୍ର ଯାଞ୍ଚ', Reports: 'ରିପୋର୍ଟ', Dashboard: 'ଡ୍ୟାସବୋର୍ଡ', Centres: 'କେନ୍ଦ୍ର', Approvals: 'ଅନୁମୋଦନ',
  'Department Coordination': 'ବିଭାଗ ସମନ୍ୱୟ', 'District Overview': 'ଜିଲ୍ଲା ସମୀକ୍ଷା', 'Data Imports': 'ତଥ୍ୟ ଆମଦାନି', 'Data Quality': 'ତଥ୍ୟ ଗୁଣବତ୍ତା', Projects: 'ପ୍ରକଳ୍ପ', 'Welfare Coverage': 'କଲ୍ୟାଣ କଭରେଜ୍', Audits: 'ଅଡିଟ୍',
  'Executive Overview': 'କାର୍ଯ୍ୟନିର୍ବାହୀ ସମୀକ୍ଷା', 'Geographic Analysis': 'ଭୌଗୋଳିକ ବିଶ୍ଳେଷଣ', 'Department Performance': 'ବିଭାଗ କାର୍ଯ୍ୟଦକ୍ଷତା', Escalations: 'ଉଚ୍ଚସ୍ତରକୁ ପଠାଯାଇଥିବା', 'Incoming Referrals': 'ଆସୁଥିବା ରେଫରାଲ୍', Assignments: 'ଦାୟିତ୍ୱ ବଣ୍ଟନ', 'Department Cases': 'ବିଭାଗ ମାମଲା',
  'My Work': 'ମୋ କାମ', 'Assigned Cases': 'ମୋତେ ଦିଆଯାଇଥିବା ମାମଲା', 'Field Visits': 'କ୍ଷେତ୍ର ପରିଦର୍ଶନ', Verification: 'ଯାଞ୍ଚ', Delivery: 'ବିତରଣ', 'Audit Dashboard': 'ଅଡିଟ୍ ଡ୍ୟାସବୋର୍ଡ', 'Assigned Inspections': 'ନିର୍ଦ୍ଦିଷ୍ଟ ଯାଞ୍ଚ', Findings: 'ଫଳାଫଳ',
  'Corrective Actions': 'ସଂଶୋଧନ ପଦକ୍ଷେପ', 'Audit History': 'ଅଡିଟ୍ ଇତିହାସ', 'My Children': 'ମୋ ପିଲାମାନେ', Benefits: 'ସୁବିଧା', 'Applications & Interventions': 'ଆବେଦନ ଓ ସହାୟତା', 'Accounts & Roles': 'ଖାତା ଓ ଭୂମିକା', 'Master Data': 'ମୂଳ ତଥ୍ୟ', 'System Health & Config': 'ସିଷ୍ଟମ୍ ସ୍ୱାସ୍ଥ୍ୟ', 'Audit Logs': 'ଅଡିଟ୍ ଲଗ୍',
  'Accessibility settings': 'ଆକ୍ସେସିବିଲିଟି ସେଟିଂସ୍', 'Demo Role Switcher': 'ଡେମୋ ଭୂମିକା ବଦଳାନ୍ତୁ', 'Search': 'ଖୋଜନ୍ତୁ', 'Language': 'ଭାଷା', 'Welcome': 'ସ୍ୱାଗତ', 'Today’s tasks': 'ଆଜିର କାର୍ଯ୍ୟ', 'Save as draft': 'ଡ୍ରାଫ୍ଟ ସଂରକ୍ଷଣ', 'Submit': 'ଦାଖଲ କରନ୍ତୁ', 'Cancel': 'ବାତିଲ', 'Next': 'ପରବର୍ତ୍ତୀ', 'Back': 'ପଛକୁ',
  'My family': 'ମୋ ପରିବାର', 'Actions needed from you': 'ଆପଣଙ୍କ ପାଇଁ ଆବଶ୍ୟକ କାର୍ଯ୍ୟ', 'Request help': 'ସହାୟତା ମାଗନ୍ତୁ',
};
export const tr = (label: string, lang: 'en' | 'or' | 'hi') => (lang === 'or' ? or[label] ?? label : label);
export function useT() { const lang = useUi().prefs.lang; return (l: string) => tr(l, lang); }
