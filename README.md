# Integrated Anganwadi & Household Welfare Platform

An interactive UI/UX prototype of a district-level platform that links **Anganwadi child growth monitoring**, **household welfare assessment**, **scheme eligibility screening**, **cross-department action** and **independent verification of benefits** in one shared workflow. Piloted (fictionally) for Sundargarh district, Odisha.

> **Prototype only.** All names, households, figures and scheme rules are fictional. No government system, Aadhaar service, Poshan Tracker API or messaging service is connected. Eligibility screening is simulated guidance, never an official decision.

## Features

- **Public landing page** with a photo slideshow, mission, how-it-works, impact and role information, in **English, Odia and Hindi**.
- **Login-as role picker** (demo role switcher, no passwords) for 10 roles: Anganwadi Worker, Lady Supervisor, CDPO, DSWO, Collector, Departmental Nodal Officer (6 departments), Department Officer, Independent Auditor, Guardian, Technical Admin.
- **Role-scoped dashboards, navigation and data** (access control is demonstrated in the UI; real enforcement would be server-side).
- **Child 360° and Household 360° profiles**, measurements, assessments (4-step wizard with mock OCR / voice assist and draft saving).
- **13-step intervention lifecycle** with deadlines, timelines and side states (returned, clarification, on hold, escalated, reopened, unable to contact, not eligible).
- **Benefit verification**: delivery is only *reported* until the family or an authorised checker confirms receipt; disputes reopen the case and trigger re-inspection; sampled cases need an independent audit before closure.
- Scheme Guide, document checklists with masked references, notifications, mock data import for the DSWO, charts with data-table fallbacks.
- **Accessibility**: font size, light / dark (charcoal) / system theme, high contrast, reduced motion, labels beside icons, English / Odia.
- Guided tour, help centre, info tooltips, offline simulation, persisted mock state with **Reset demo**.

## The 13-step lifecycle

1. Potential gap identified · 2. Household assessment · 3. Supervisor review · 4. Referral approval · 5. Department assignment · 6. Eligibility verification · 7. Documents requested · 8. Official decision · 9. Approved / sanctioned · 10. Benefit or service delivered · 11. Independent receipt confirmation · 12. Independent verification · 13. Verified closure

## Tech stack

React 19 · TypeScript · Vite · React Router (hash routing) · Recharts · lucide-react · hand-written CSS design system. State is a small in-browser store persisted to `localStorage` (no backend).

## How to run

### 1. Prerequisites

- **Node.js 20 or newer** (includes `npm`). Check with `node -v` and `npm -v`. Download from <https://nodejs.org> if missing.
- **Git** (only needed to clone the repository).
- A modern browser (Chrome, Edge, Firefox or Safari).

### 2. Get the code

```bash
git clone https://github.com/<your-username>/<repo-name>.git
cd <repo-name>
```

Or download the ZIP from GitHub, extract it and open a terminal in the extracted folder.

### 3. Install dependencies

```bash
npm install
```

### 4. Start the app (development)

```bash
npm run dev
```

Then open **<http://localhost:5173>** in your browser. The landing page appears first; press **Login**, choose a role, and continue. The page reloads automatically when you edit code. Stop the server with `Ctrl + C`.

### 5. Production build (optional)

```bash
npm run build      # type-checks, then builds into dist/
npm run preview    # serves the build at http://localhost:4173
```

The build is a static site, so the `dist/` folder can be hosted on any static host. Routing uses the URL hash (`#/...`), so no server rewrite rules are needed.

### Troubleshooting

| Problem | Fix |
|---|---|
| `npm: command not found` | Install Node.js 20+ and reopen the terminal. |
| Port 5173 already in use | Stop the other process, or run `npx vite --port 3000` and open that port. |
| Blank page or odd data after pulling updates | Open **Profile menu → Reset demo data**, or clear the site's local storage in the browser. |
| Install errors after switching Node versions | Delete the `node_modules` folder and run `npm install` again. |
| Landing photos missing | Check that `public/images/hero-1.jpg` to `hero-4.jpg` exist; the page falls back to illustrations. |

All demo data lives in your browser's `localStorage`, so nothing is sent anywhere and each browser starts fresh.

## Demo walkthrough

Open the landing page, press **Login**, and follow this path (use the **Switch role** button in the header to change roles):

1. **DSWO** (Pradeep Sahoo): district overview, data imports, flagged children.
2. **Anganwadi Worker** (Lakshmi Naik): open the Behera household (HH-0157) and complete the household assessment.
3. **Lady Supervisor** (Rashmi Panda): review and forward to the CDPO.
4. **CDPO** (Sunita Mohanty): approve and route each gap to a department.
5. **Nodal Officer** (e.g. Bimal Dash): allocate to a field officer.
6. **Department Officer** (e.g. Bhaskar Ekka): check eligibility, verify documents, record the decision, report delivery.
7. **Guardian** (Gita Behera): confirm receipt, or report a problem to reopen the case.
8. **Auditor** (Ranjan Mahapatra): inspect sampled cases.
9. **DSWO** again: see updated dashboards.

Use **Profile menu → Reset demo data** to return to the starting state.

## Project structure

```
src/
  App.tsx            route table with role guards
  Shell.tsx          layout: sidebar, header, tour, accessibility panel
  store.tsx          app + UI state, persisted actions (lifecycle logic)
  access.ts          role scoping of data
  nav.ts             per-role navigation + Odia strings
  data/              reference data, screening rules, deterministic seed data
  pages/             Landing, Login panel, dashboards and role workspaces
  ui.tsx             shared components and chart wrappers
  styles.css         design system (light / charcoal dark / high contrast)
public/images/       landing-page photos (hero-1..4.jpg)
```

## Images

The landing page photos in `public/images/` are AI-generated placeholders. Replace them with consented or properly licensed photographs before any real use (see `public/images/README.txt`).

## Limitations

- Front-end only: no backend, authentication, or real access enforcement.
- Odia covers menus, headings and key buttons inside the app; Hindi covers the landing page only. Translations should be reviewed by native speakers.
- Impact figures on the landing page describe system design, not measured results.

## License

No license has been chosen yet. Add one (for example MIT) before publishing if you want others to reuse the code.
