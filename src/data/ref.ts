import type { Answers, Block, Centre, DeptId, EligStatus, Flag, Gap, Persona, Priority, RoleId, SectorG, SectorName } from '../types';

export const DEMO_TODAY = '2026-12-22';
export const RULE_VERSION = 'PILOT-RULES v0.3 (illustrative)';

export const blocks: Block[] = [
  { id: 'B1', name: 'Sundargarh Sadar' }, { id: 'B2', name: 'Hemgir' }, { id: 'B3', name: 'Lephripara' },
];
export const sectors: SectorG[] = [
  { id: 'S1', name: 'Kansbahal Sector', blockId: 'B1' }, { id: 'S2', name: 'Birkera Sector', blockId: 'B1' },
  { id: 'S3', name: 'Hemgir Sector', blockId: 'B2' }, { id: 'S4', name: 'Lephripara Sector', blockId: 'B3' },
];
export const centres: Centre[] = [
  { id: 'C1', name: 'AWC Kansbahal-1', sectorId: 'S1', blockId: 'B1', village: 'Kansbahal', awwId: 'p-aww' },
  { id: 'C2', name: 'AWC Kansbahal-2', sectorId: 'S1', blockId: 'B1', village: 'Tangarpali', awwId: 'x-aww2' },
  { id: 'C3', name: 'AWC Birkera-1', sectorId: 'S2', blockId: 'B1', village: 'Birkera', awwId: 'x-aww3' },
  { id: 'C4', name: 'AWC Birkera-2', sectorId: 'S2', blockId: 'B1', village: 'Sargipali', awwId: 'x-aww4' },
  { id: 'C5', name: 'AWC Hemgir-1', sectorId: 'S3', blockId: 'B2', village: 'Hemgir', awwId: 'x-aww5' },
  { id: 'C6', name: 'AWC Hemgir-2', sectorId: 'S3', blockId: 'B2', village: 'Garjanbahal', awwId: 'x-aww6' },
  { id: 'C7', name: 'AWC Lephripara-1', sectorId: 'S4', blockId: 'B3', village: 'Lephripara', awwId: 'x-aww7' },
  { id: 'C8', name: 'AWC Lephripara-2', sectorId: 'S4', blockId: 'B3', village: 'Kuliposh', awwId: 'x-aww8' },
];
export const centreName = (id: string) => centres.find(c => c.id === id)?.name ?? id;
export const blockOfCentre = (id: string) => blocks.find(b => b.id === centres.find(c => c.id === id)?.blockId)?.name ?? '';

export const deptName: Record<DeptId, string> = {
  health: 'Health & Family Welfare', food: 'Food & Civil Supplies', housing: 'Housing', rural: 'Rural Development',
  water: 'Water & Sanitation', social: 'Social Security',
};
export const deptShort: Record<DeptId, string> = { health: 'Health', food: 'Food Supplies', housing: 'Housing', rural: 'Rural Dev.', water: 'Water & Sanitation', social: 'Social Security' };
export const deptList = Object.keys(deptName) as DeptId[];
export const sectorDept: Record<SectorName, DeptId> = {
  Health: 'health', Nutrition: 'health', 'Food Security': 'food', Housing: 'housing',
  'Water & Sanitation': 'water', 'Social Security': 'social', 'Education & Development': 'social',
};
export const sectorList: SectorName[] = ['Health', 'Nutrition', 'Food Security', 'Housing', 'Water & Sanitation', 'Social Security', 'Education & Development'];

export const roleMeta: Record<RoleId, { label: string; short: string; mobile: boolean }> = {
  aww: { label: 'Anganwadi Worker', short: 'AWW', mobile: true },
  ls: { label: 'Lady Supervisor', short: 'LS', mobile: false },
  cdpo: { label: 'Child Development Project Officer', short: 'CDPO', mobile: false },
  dswo: { label: 'District Social Welfare Officer', short: 'DSWO', mobile: false },
  collector: { label: 'Collector / Sub-Collector', short: 'Collector', mobile: false },
  nodal: { label: 'Departmental Nodal Officer', short: 'Nodal Officer', mobile: false },
  officer: { label: 'Designated Department Officer', short: 'Field Officer', mobile: true },
  auditor: { label: 'Independent Inspecting Officer', short: 'Auditor', mobile: true },
  guardian: { label: 'Household / Guardian', short: 'Guardian', mobile: true },
  admin: { label: 'Technical Administrator', short: 'Tech Admin', mobile: false },
};

const P = (id: string, name: string, role: RoleId, title: string, scope: string, extra: Partial<Persona> = {}): Persona => ({
  id, name, role, title, scope, initials: name.split(' ').filter(w => /^[A-Z]/.test(w) && !w.endsWith('.')).slice(0, 2).map(w => w[0]).join(''), ...extra,
});
export const personas: Persona[] = [
  P('p-aww', 'Lakshmi Naik', 'aww', 'Anganwadi Worker', 'AWC Kansbahal-1', { centreId: 'C1', sectorId: 'S1', blockId: 'B1' }),
  P('p-ls', 'Rashmi Panda', 'ls', 'Lady Supervisor', 'Kansbahal Sector', { sectorId: 'S1', blockId: 'B1' }),
  P('p-cdpo', 'Sunita Mohanty', 'cdpo', 'CDPO', 'Sundargarh Sadar project', { blockId: 'B1' }),
  P('p-dswo', 'Pradeep Sahoo', 'dswo', 'District Social Welfare Officer', 'Sundargarh district'),
  P('p-collector', 'Anand Mishra', 'collector', 'Collector', 'Sundargarh district'),
  P('p-nodal-health', 'Dr. Kavita Rout', 'nodal', 'Nodal Officer, Health', 'Health & Family Welfare', { dept: 'health' }),
  P('p-nodal-food', 'Bimal Dash', 'nodal', 'Nodal Officer, Food Supplies', 'Food & Civil Supplies', { dept: 'food' }),
  P('p-nodal-housing', 'Suresh Pattnaik', 'nodal', 'Nodal Officer, Housing', 'Housing', { dept: 'housing' }),
  P('p-nodal-rural', 'Anita Sethy', 'nodal', 'Nodal Officer, Rural Development', 'Rural Development', { dept: 'rural' }),
  P('p-nodal-water', 'Gopal Meher', 'nodal', 'Nodal Officer, Water & Sanitation', 'Water & Sanitation', { dept: 'water' }),
  P('p-nodal-social', 'Manjula Bag', 'nodal', 'Nodal Officer, Social Security', 'Social Security', { dept: 'social' }),
  P('p-off-health', 'Dr. Meena Toppo', 'officer', 'Medical Officer', 'Health · Sundargarh Sadar', { dept: 'health' }),
  P('p-off-health2', 'Sarita Kisan', 'officer', 'ANM (Auxiliary Nurse Midwife)', 'Health · Kansbahal', { dept: 'health' }),
  P('p-off-food', 'Bhaskar Ekka', 'officer', 'Food Supplies Officer', 'Food & Civil Supplies', { dept: 'food' }),
  P('p-off-housing', 'Dilip Barik', 'officer', 'Housing Officer', 'Housing', { dept: 'housing' }),
  P('p-off-rural', 'Jyoti Lakra', 'officer', 'Block Development Officer (Sanitation)', 'Rural Development', { dept: 'rural' }),
  P('p-off-water', 'Rakesh Dehury', 'officer', 'Junior Engineer, Water Supply', 'Water & Sanitation', { dept: 'water' }),
  P('p-off-social', 'Pramila Xess', 'officer', 'Social Security Officer', 'Social Security', { dept: 'social' }),
  P('p-auditor', 'Ranjan Mahapatra', 'auditor', 'Independent Inspecting Officer', 'Sundargarh sample'),
  P('p-guardian', 'Sabita Naik', 'guardian', 'Guardian · Naik family', 'Household HH-0142', { householdId: 'HH-0142' }),
  P('p-guardian2', 'Gita Behera', 'guardian', 'Guardian · Behera family', 'Household HH-0157', { householdId: 'HH-0157' }),
  P('p-admin', 'Tapan Kar', 'admin', 'Technical Administrator', 'System'),
];
export const officersOf = (d: DeptId) => personas.filter(p => p.role === 'officer' && p.dept === d);

export const STAGES = [
  { n: 1, key: 'gap', label: 'Potential gap identified', plain: 'We noticed something that may need support' },
  { n: 2, key: 'assess', label: 'Household assessment', plain: 'Anganwadi worker recorded your family details' },
  { n: 3, key: 'ls', label: 'Supervisor review', plain: 'Supervisor is checking the details' },
  { n: 4, key: 'approval', label: 'Referral approval', plain: 'Project officer is approving the request' },
  { n: 5, key: 'assign', label: 'Department assignment', plain: 'A department officer is being assigned' },
  { n: 6, key: 'elig', label: 'Eligibility verification', plain: 'Officer is checking if you qualify' },
  { n: 7, key: 'docs', label: 'Documents requested', plain: 'Some documents are needed from you' },
  { n: 8, key: 'decision', label: 'Official decision', plain: 'Waiting for the official decision' },
  { n: 9, key: 'sanction', label: 'Approved / sanctioned', plain: 'Approved' },
  { n: 10, key: 'delivery', label: 'Benefit or service delivered', plain: 'Benefit is being delivered' },
  { n: 11, key: 'receipt', label: 'Independent receipt confirmation', plain: 'Please confirm that you received it' },
  { n: 12, key: 'verify', label: 'Independent verification', plain: 'Final independent check' },
  { n: 13, key: 'closed', label: 'Verified closure', plain: 'Completed and verified' },
];
export const flagLabel: Record<Flag, string> = {
  returned: 'Returned for correction', clarification: 'Pending clarification', not_eligible: 'Not eligible (reason documented)',
  on_hold: 'On hold', escalated: 'Escalated', reopened: 'Reopened', unable_contact: 'Unable to contact',
};
export const flagPlain: Record<Flag, string> = {
  returned: 'Sent back to fix some details', clarification: 'We need a little more information', not_eligible: 'Not eligible under current rules',
  on_hold: 'Temporarily paused', escalated: 'Raised to a senior officer', reopened: 'Reopened for another look', unable_contact: 'We could not reach you',
};
export const eligLabel: Record<EligStatus, string> = {
  potential: 'Potentially eligible (screening)', unknown: 'Eligibility unknown', missing_info: 'Missing information',
  pending_verification: 'Pending official verification', verified_eligible: 'Officially verified eligible',
  verified_not_eligible: 'Officially verified not eligible', applied: 'Application submitted', approved: 'Approved',
  received: 'Benefit received', revalidation: 'Revalidation due',
};
export const eligHelp: Record<EligStatus, string> = {
  potential: 'A simulated screening rule matched. This is NOT an official decision.',
  unknown: 'We do not have enough answers to say. This is not a "no".',
  missing_info: 'Some facts or documents are still needed.',
  pending_verification: 'A department officer has been asked to check this officially.',
  verified_eligible: 'The responsible department has confirmed eligibility.',
  verified_not_eligible: 'The department has confirmed the family does not qualify; a reason is recorded.',
  applied: 'An application has been submitted to the department.', approved: 'The department has sanctioned the benefit.',
  received: 'The benefit has been delivered and confirmed.', revalidation: 'The benefit needs to be re-checked on schedule.',
};
export const priorityTone: Record<Priority, string> = { urgent: 'crit', high: 'warn', medium: 'info', low: 'neutral' };

export interface Scheme {
  id: string; name: string; dept: DeptId; sector: SectorName; objective: string; beneficiaries: string; criteria: string[];
  benefits: string; docs: string[]; altDocs: string[]; procedure: string[]; office: string; revalidation: string; updated: string;
}
export const schemes: Scheme[] = [
  { id: 'SCH-RC', name: 'Ration Card Member Inclusion (illustrative)', dept: 'food', sector: 'Food Security',
    objective: 'Add eligible household members to the subsidised food-grain entitlement.', beneficiaries: 'Households with a valid ration card where one or more members are not yet listed, or with no card.',
    criteria: ['Resident of the district', 'Not already listed on another card', 'Household income within pilot limit (₹1,50,000 per year, illustrative)'],
    benefits: 'Subsidised monthly food grains per listed member.', docs: ['Existing ration card (if any)', 'Birth certificate or school/Anganwadi record of the member', 'Address proof'],
    altDocs: ['Anganwadi enrolment record in place of birth certificate (for children)'], procedure: ['Anganwadi worker records the gap', 'Food Supplies Officer checks documents', 'Supply office updates the card', 'Family confirms receipt of the updated card'],
    office: 'Block Supply Office, Sundargarh Sadar · Help line 1800-XXX-0001 (fictional)', revalidation: 'Every 3 years (illustrative)', updated: '2026-11-04' },
  { id: 'SCH-HOUSE', name: 'Rural Housing Assistance (illustrative)', dept: 'housing', sector: 'Housing',
    objective: 'Support families living in kutcha or semi-pucca houses to build a safe permanent home.', beneficiaries: 'Rural households with income below pilot limit and no pucca house.',
    criteria: ['Household lives in kutcha or semi-pucca house', 'Annual income below ₹1,20,000 (illustrative)', 'No pucca house owned by any member'],
    benefits: 'Financial assistance in instalments linked to construction stages.', docs: ['Land / homestead record', 'Income certificate', 'Bank account passbook (masked copy)'],
    altDocs: ['Self-declaration with Gram Panchayat attestation for income'], procedure: ['Gap recorded after assessment', 'Housing Officer verifies site and papers', 'Sanction by block office', 'Instalments released; stage-wise inspection'],
    office: 'Block Development Office · Help line 1800-XXX-0002 (fictional)', revalidation: 'Not applicable after final instalment', updated: '2026-10-18' },
  { id: 'SCH-PENS', name: 'Widow / Elderly Pension (illustrative)', dept: 'social', sector: 'Social Security',
    objective: 'Provide a monthly pension to eligible elderly, widowed or disabled persons.', beneficiaries: 'Persons aged 60+, widows and persons with disability in low-income households.',
    criteria: ['Age 60+ OR widow OR certified disability', 'Annual household income below ₹1,00,000 (illustrative)', 'Not receiving another pension'],
    benefits: '₹500–₹900 per month (illustrative) credited to bank account.', docs: ['Age proof or death certificate of spouse', 'Bank account details', 'Income certificate'],
    altDocs: ['School leaving certificate or voter record for age proof'], procedure: ['Application collected via Anganwadi worker', 'Social Security Officer verifies', 'Sanction order', 'Monthly credit; yearly life certificate'],
    office: 'District Social Security Office · Help line 1800-XXX-0003 (fictional)', revalidation: 'Yearly life/residence certificate', updated: '2026-09-30' },
  { id: 'SCH-IMM', name: 'Child Immunisation Follow-up (illustrative)', dept: 'health', sector: 'Health',
    objective: 'Ensure children complete the recommended immunisation schedule.', beneficiaries: 'Children 0–6 years enrolled at Anganwadi with due or overdue vaccines.',
    criteria: ['Child below 6 years', 'One or more vaccines due or overdue'], benefits: 'Free vaccination at the nearest session site.', docs: ['Mother and Child Protection card'],
    altDocs: ['Health worker record if card is lost'], procedure: ['ANM is notified', 'Home or session-site visit', 'Vaccine given and recorded', 'Guardian confirms'], office: 'Primary Health Centre / ANM · Help line 104 (illustrative)', revalidation: 'Per vaccination schedule', updated: '2026-12-01' },
  { id: 'SCH-MED', name: 'Child Medical Check & Nutrition Referral (illustrative)', dept: 'health', sector: 'Nutrition',
    objective: 'Arrange a medical check when a child’s measurements need follow-up.', beneficiaries: 'Children flagged at Anganwadi for follow-up (screening only; not a diagnosis).',
    criteria: ['Measurement lower than expected for age OR missed measurement cycle'], benefits: 'Medical examination and, if advised, nutrition support.', docs: ['Child’s growth record'], altDocs: [],
    procedure: ['AWW flags follow-up', 'Supervisor confirms measurement', 'Medical Officer examines', 'Plan shared with family'], office: 'Community Health Centre · Help line 104 (illustrative)', revalidation: 'Re-check every 3 months', updated: '2026-12-10' },
  { id: 'SCH-WATER', name: 'Safe Drinking Water Access (illustrative)', dept: 'water', sector: 'Water & Sanitation',
    objective: 'Connect households without a safe drinking-water source.', beneficiaries: 'Households relying on unprotected sources or travelling far for water.',
    criteria: ['No tap or protected handpump within 200 m (illustrative)'], benefits: 'Tap connection or new community handpump.', docs: ['Address proof'], altDocs: ['Panchayat certificate'],
    procedure: ['Gap recorded', 'Junior Engineer surveys', 'Work order', 'Installation and confirmation'], office: 'RWSS Section Office (fictional)', revalidation: 'Not applicable', updated: '2026-08-12' },
  { id: 'SCH-TOILET', name: 'Household Toilet Support (illustrative)', dept: 'rural', sector: 'Water & Sanitation',
    objective: 'Support construction of a household toilet.', beneficiaries: 'Households without a functional toilet.', criteria: ['No functional toilet in household'], benefits: 'Financial support for toilet construction.',
    docs: ['Address proof', 'Bank account details'], altDocs: [], procedure: ['Gap recorded', 'Block officer verifies', 'Sanction', 'Construction and photo verification'], office: 'Block Development Office (fictional)', revalidation: 'Not applicable', updated: '2026-07-25' },
  { id: 'SCH-EARLY', name: 'Early Learning & Disability Support (illustrative)', dept: 'social', sector: 'Education & Development',
    objective: 'Provide developmental support for children needing extra help.', beneficiaries: 'Children with developmental concerns noted by Anganwadi worker (not a diagnosis).',
    criteria: ['Milestones not yet reached for age (observation only)'], benefits: 'Early-intervention sessions and aids.', docs: ['Assessment note'], altDocs: [], procedure: ['Observation recorded', 'Specialist visit', 'Plan agreed with family'], office: 'District Early Intervention Centre (fictional)', revalidation: 'Every 6 months', updated: '2026-06-15' },
];
export const schemeById = (id: string) => schemes.find(s => s.id === id);

export function docsFor(schemeId: string): { name: string; alt?: string }[] {
  const s = schemeById(schemeId);
  if (!s) return [];
  return s.docs.map((d, i) => ({ name: d, alt: i === 0 && s.altDocs[0] ? s.altDocs[0] : undefined }));
}

/** Simulated screening rules — NOT an official eligibility decision. */
export function screen(a: Answers, children: { id: string; name: string; flagged?: boolean; attendanceLow?: boolean }[], hhName: string): Gap[] {
  const gaps: Gap[] = [];
  const incomeKnown = !!a.income && a.income !== 'unknown' && /\d/.test(a.income);
  const income = incomeKnown ? Number(String(a.income).replace(/[^0-9]/g, '')) : NaN;
  const mk = (g: Omit<Gap, 'confidence' | 'missing'> & { confidence?: Gap['confidence']; missing?: string[] }) => gaps.push({ confidence: 'potential', missing: [], ...g });
  if (a.rationCard === 'none' || a.rationCard === 'member_missing') mk({ key: 'ration', sector: 'Food Security', dept: 'food', title: a.rationCard === 'none' ? 'Ration card for household' : 'Ration card member inclusion', schemeId: 'SCH-RC', priority: 'medium', beneficiary: hhName,
    reason: a.rationCard === 'none' ? 'Household reports no ration card.' : 'One or more members are not listed on the household ration card.', missing: a.birthCert === 'no' ? ['Birth certificate of member'] : [], confidence: incomeKnown ? 'potential' : 'unknown' });
  else if (a.rationCard === 'unknown') mk({ key: 'ration', sector: 'Food Security', dept: 'food', title: 'Ration card status check', schemeId: 'SCH-RC', priority: 'low', beneficiary: hhName, reason: 'Ration card status could not be confirmed during the visit.', confidence: 'unknown', missing: ['Ration card number or copy'] });
  if ((a.houseType === 'kutcha' || a.houseType === 'semi') && (!incomeKnown || income < 120000)) mk({ key: 'housing', sector: 'Housing', dept: 'housing', title: 'Housing assistance', schemeId: 'SCH-HOUSE', priority: 'medium', beneficiary: hhName,
    reason: `Lives in a ${a.houseType === 'kutcha' ? 'kutcha' : 'semi-pucca'} house${incomeKnown ? ` and reported income ₹${income.toLocaleString('en-IN')} is below the pilot limit` : '; income not yet known'}.`, confidence: incomeKnown ? 'potential' : 'unknown', missing: incomeKnown ? [] : ['Annual household income'] });
  if (a.toilet === 'no') mk({ key: 'toilet', sector: 'Water & Sanitation', dept: 'rural', title: 'Household toilet support', schemeId: 'SCH-TOILET', priority: 'medium', beneficiary: hhName, reason: 'No functional toilet reported in the household.' });
  if (a.water === 'open' || a.water === 'far') mk({ key: 'water', sector: 'Water & Sanitation', dept: 'water', title: 'Safe drinking water access', schemeId: 'SCH-WATER', priority: 'medium', beneficiary: hhName, reason: a.water === 'open' ? 'Drinking water comes from an unprotected source.' : 'Safe water source is far (more than 200 m).' });
  if ((Number(a.elderly) > 0 || a.widowDisabled === 'yes') && (!incomeKnown || income < 100000)) mk({ key: 'pension', sector: 'Social Security', dept: 'social', title: 'Widow / elderly pension application', schemeId: 'SCH-PENS', priority: 'medium', beneficiary: 'Eligible household member', reason: 'Household has an elderly, widowed or disabled member and income is within or not above the pilot limit.', confidence: incomeKnown ? 'potential' : 'unknown', missing: [a.bank === 'no' ? 'Bank account' : '', a.incomeCert === 'no' ? 'Income certificate' : ''].filter(Boolean) });
  const kid = children.find(c => c.flagged) ?? children[0];
  if (a.immunisation === 'no' && kid) mk({ key: 'imm', sector: 'Health', dept: 'health', title: 'Immunisation follow-up', schemeId: 'SCH-IMM', priority: 'high', beneficiary: kid.name, childId: kid.id, reason: 'Guardian reports immunisations are not up to date.' });
  if (a.lowWeight === 'yes' && kid) mk({ key: 'med', sector: 'Nutrition', dept: 'health', title: 'Medical check & nutrition referral', schemeId: 'SCH-MED', priority: 'urgent', urgent: true, beneficiary: kid.name, childId: kid.id, reason: 'Weight is lower than expected for age at the last measurement. This is a screening flag only — not a diagnosis.' });
  return gaps;
}

export const glossary: [string, string][] = [
  ['AWC', 'Anganwadi Centre — the village childcare and nutrition centre.'], ['AWW', 'Anganwadi Worker — the frontline worker running the centre.'],
  ['LS', 'Lady Supervisor — supervises a group of Anganwadi Centres (a sector).'], ['CDPO', 'Child Development Project Officer — manages all centres in a block/project.'],
  ['DSWO', 'District Social Welfare Officer — district-level welfare lead.'], ['ANM', 'Auxiliary Nurse Midwife — village health worker.'],
  ['MUAC', 'Mid-Upper Arm Circumference — arm measurement used to screen nutrition.'], ['THR', 'Take-Home Ration — packaged food given to families.'],
  ['HCM', 'Hot Cooked Meal served at the centre.'], ['Screening', 'A simulated rule check that flags a possible gap. It is not an official decision.'],
  ['Intervention', 'A specific welfare gap that needs an outcome (e.g. ration card inclusion).'], ['Task', 'An action given to a person.'],
  ['Field visit', 'An actual planned or completed visit to a household.'], ['Verified closure', 'A case closed only after delivery is independently confirmed.'],
];
