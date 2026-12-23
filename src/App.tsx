import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Shell } from './Shell';
import Landing from './pages/Landing';
import Dashboard from './pages/dashboards';
import { ChildProfile, ChildrenList } from './pages/children';
import { AssessmentWizard, HouseholdList, HouseholdProfile } from './pages/households';
import { InterventionDetail, InterventionList } from './pages/interventions';
import { NotificationsPage, Tasks, VisitForm, Visits } from './pages/work';
import { Help, SchemeDetail, SchemeGuide } from './pages/guide';
import { Centres, Coordination, FieldChecks, Priority, Reports, Reviews } from './pages/supervision';
import { AuditsOverview, Coverage, Imports, Projects, Quality } from './pages/district';
import { Departments, Escalations, Geo } from './pages/exec';
import { Assignments, Delivery, Referrals, Verification } from './pages/dept';
import { Actions, Findings, History, InspectionDetail, Inspections } from './pages/audit';
import { Benefits } from './pages/guardian';
import { Accounts, Logs, Master, SysHealth } from './pages/admin';
import { usePersona } from './store';
import { Empty } from './ui';
import type { RoleId } from './types';
import { roleMeta } from './data/ref';

const ALL: RoleId[] = ['aww', 'ls', 'cdpo', 'dswo', 'collector', 'nodal', 'officer', 'auditor', 'guardian', 'admin'];
const R = (roles: RoleId[], el: ReactNode) => ({ roles, el });
const routes: Record<string, { roles: RoleId[]; el: ReactNode }> = {
  '': R(ALL, <Dashboard />),
  children: R(['aww', 'ls', 'cdpo', 'dswo', 'guardian'], <ChildrenList />), 'children/:id': R(['aww', 'ls', 'cdpo', 'dswo', 'guardian'], <ChildProfile />),
  priority: R(['ls', 'cdpo', 'dswo'], <Priority />),
  households: R(['aww', 'ls', 'cdpo', 'dswo'], <HouseholdList />), 'households/:id': R(['aww', 'ls', 'cdpo', 'dswo'], <HouseholdProfile />), 'households/:id/assess': R(['aww'], <AssessmentWizard />),
  interventions: R(['aww', 'ls', 'cdpo', 'dswo', 'nodal', 'officer', 'guardian'], <InterventionList />), 'interventions/:id': R(['aww', 'ls', 'cdpo', 'dswo', 'collector', 'nodal', 'officer', 'auditor', 'guardian'], <InterventionDetail />),
  tasks: R(['aww', 'ls'], <Tasks />), visits: R(['aww', 'officer', 'ls'], <Visits />), 'visits/new': R(['aww', 'officer'], <VisitForm />),
  notifications: R(ALL, <NotificationsPage />), help: R(ALL, <Help />), schemes: R(['aww', 'ls', 'cdpo', 'dswo', 'nodal', 'officer', 'auditor'], <SchemeGuide />), 'schemes/:id': R(ALL, <SchemeDetail />),
  reviews: R(['ls'], <Reviews />), approvals: R(['cdpo'], <Reviews />), centres: R(['ls', 'cdpo'], <Centres />), fieldchecks: R(['ls'], <FieldChecks />), coordination: R(['cdpo'], <Coordination />),
  reports: R(['ls', 'cdpo', 'dswo', 'collector', 'nodal'], <Reports />),
  imports: R(['dswo'], <Imports />), quality: R(['dswo'], <Quality />), projects: R(['dswo'], <Projects />), coverage: R(['dswo'], <Coverage />), audits: R(['dswo', 'collector'], <AuditsOverview />),
  geo: R(['collector'], <Geo />), departments: R(['collector'], <Departments />), escalations: R(['collector', 'nodal'], <Escalations />),
  referrals: R(['nodal'], <Referrals />), assignments: R(['nodal'], <Assignments />), verification: R(['officer'], <Verification />), delivery: R(['officer'], <Delivery />),
  inspections: R(['auditor'], <Inspections />), 'inspections/:id': R(['auditor'], <InspectionDetail />), findings: R(['auditor'], <Findings />), actions: R(['auditor'], <Actions />), history: R(['auditor'], <History />),
  benefits: R(['guardian'], <Benefits />),
  accounts: R(['admin'], <Accounts />), master: R(['admin'], <Master />), health: R(['admin'], <SysHealth />), logs: R(['admin'], <Logs />),
};
function Guard({ roles, children }: { roles: RoleId[]; children: ReactNode }) {
  const p = usePersona()!;
  if (!roles.includes(p.role)) return <Empty title="This page is not part of your role’s workspace">Your role ({roleMeta[p.role].label}) does not include this section. This demonstrates role-based access — in production it is enforced by the backend as well.</Empty>;
  return <>{children}</>;
}
function Protected() { const p = usePersona(); return p ? <Shell /> : <Navigate to="/welcome" replace />; }
export default function App() {
  return (
    <Routes>
      <Route path="/welcome" element={<Landing />} /><Route path="/login" element={<Landing openLogin />} />
      <Route element={<Protected />}>
        {Object.entries(routes).map(([path, r]) => <Route key={path} path={path} index={path === ''} element={<Guard roles={r.roles}>{r.el}</Guard>} />)}
        <Route path="*" element={<Empty title="Page not found">Use the menu to go to a section.</Empty>} />
      </Route>
    </Routes>
  );
}
