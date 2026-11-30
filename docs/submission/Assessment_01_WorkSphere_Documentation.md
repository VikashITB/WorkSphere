# WorkSphere

## Assessment 01 — Frontend Architecture

**Submitted by:** Vikash Kumar Gupta  
**Repository:** https://github.com/VikashITB/WorkSphere  
**Document type:** Technical project documentation  
**Verification date:** 30 November 2026 (Asia/Calcutta)

---

## Table of contents

1. Executive summary
2. Objectives and scope
3. Technology stack
4. Application architecture
5. Role-based workspaces
6. Navigation and protected routes
7. Authentication and authorization
8. Main application features
9. Forms and validation
10. Responsive design
11. Project folder structure
12. Local setup
13. Automated testing
14. Design decisions and limitations
15. Repository and commit information

## 1. Executive summary

WorkSphere is a Next.js App Router frontend for a multi-tenant project-management and workflow platform. Assessment 01 focuses on frontend architecture: role-specific workspace shells, protected route groups, reusable UI components, demo workspace views, validated forms, responsive layouts, and automated checks.

The repository currently uses synthetic demonstration data. It does not demonstrate a production database, live API integration, deployment, or real user authentication. The assessment implementation intentionally makes these boundaries visible in the UI and documentation.

## 2. Objectives and scope

The assessed scope is a frontend architecture that supports four workspace roles, role-specific navigation, reusable dashboards and pages, server-side session checks, client-side interactions, and a maintainable feature-oriented source layout.

Included scope:

- App Router route organization for admin, owner, manager, and member workspaces.
- Protected workspace layouts using the existing session and role utilities.
- Dashboard, organization, directory, project, team, member, task, milestone, notification, settings, and form demonstrations.
- Search/filter interactions in directory-style views.
- Validation tests, linting, TypeScript checking, and production build verification.

Out of scope or not verified: persistent storage, production identity provider integration, live backend APIs, deployment, real user records, and browser screenshots.

## 3. Technology stack

| Technology | Verified use |
|---|---|
| Next.js 16.4.6 | App Router application, layouts, pages, server actions, build |
| React 19.3.0 | UI components and client interactions |
| TypeScript | Static typing and `tsc --noEmit` validation |
| Tailwind CSS 4.3.3 | Utility-first styling in `globals.css` and components |
| React Hook Form | Project form state and submission handling |
| Zod 4.6.7 | Project and login schema validation |
| `@hookform/resolvers` | React Hook Form/Zod integration |
| `jose` | Signed JWT session creation and verification |
| `lucide-react` | Interface icons |
| Vitest + Testing Library | Automated component, schema, navigation, and permission tests |
| `server-only` | Server-only session module boundary |

## 4. Application architecture

### Next.js App Router

Routes live below `apps/web/src/app`. Role segments use separate layouts:

- `app/admin/layout.tsx`
- `app/owner/layout.tsx`
- `app/manager/layout.tsx`
- `app/member/layout.tsx`

Each layout wraps its children in `ProtectedWorkspace` with the required role. Pages are colocated below the matching route segment, for example `app/owner/projects/page.tsx`.

### Feature-based organization

Reusable application behavior is separated into `src/features`, including dashboard, authentication, projects, admin pages, and shared workspace pages. Shared visual and form primitives live under `src/components`; session, permissions, and navigation configuration live under `src/lib`.

### Shared shell and server/client split

`WorkspaceShell` is a client component because it manages mobile navigation state and active pathname styling. `ProtectedWorkspace` is server-only and performs the role check before rendering the shell. Dashboard and route page entry points are server components by default; interactive directory and workspace views opt into client components for local search/filter state. The session module is explicitly marked `server-only`.

## 5. Role-based workspaces

| Role | Workspace | Main purpose |
|---|---|---|
| Platform Administrator | Platform Console | Platform-level organizations, users, audit view, and settings |
| Organization Owner | Acme Corporation | Organization overview, projects, teams, members, and settings |
| Project Manager | Acme Corporation | Project delivery, tasks, milestones, and team workload |
| Team Member | Acme Corporation | Personal dashboard, tasks, projects, and notifications |

The values shown in the current navigation configuration are synthetic demo identities, not production user records.

## 6. Navigation and protected routes

Navigation is defined in `apps/web/src/lib/navigation.ts` as a `workspaceConfig` record keyed by `WorkspaceRole`. `WorkspaceShell` maps navigation icon names to Lucide icons, marks the current route with `aria-current="page"`, and provides a responsive mobile drawer.

Verified destination groups:

- Platform Administrator: `/admin/dashboard`, `/admin/organizations`, `/admin/users`, `/admin/audit-logs`, `/admin/settings`.
- Organization Owner: `/owner/dashboard`, `/owner/projects`, `/owner/teams`, `/owner/members`, `/owner/settings`.
- Project Manager: `/manager/dashboard`, `/manager/projects`, `/manager/tasks`, `/manager/milestones`, `/manager/team`.
- Team Member: `/member/dashboard`, `/member/tasks`, `/member/projects`, `/member/notifications`.

The production build route manifest generated all of these destinations. This confirms route compilation and registration; it is not a substitute for an authenticated browser walkthrough.

## 7. Authentication and authorization

`src/lib/auth/session.ts` creates and verifies a signed HS256 JWT with `jose`. The token contains the role and organization ID, uses the user ID as JWT subject, and sets issuer `worksphere` and audience `worksphere-web`. Session duration is 30 minutes.

The session is stored in the `worksphere_session` cookie with `httpOnly: true`, `sameSite: "lax"`, `path: "/"`, a 30-minute `maxAge`, and `secure: true` when `NODE_ENV` is production. The configured secret is read from `WORKSPHERE_SESSION_SECRET`, decoded from base64, and must be exactly 32 bytes.

`requireRole` redirects unauthenticated users to `/login`, and redirects sessions whose role is not in the allowed list to `/unauthorized`. Each role layout calls `ProtectedWorkspace`, which calls `requireRole([role])`; therefore an owner route does not accept a manager or member session through that layout.

The current login form is explicitly a development demonstration. `demoLogin` is disabled in production and unless `WORKSPHERE_ENABLE_DEMO_AUTH=true`. It selects a synthetic role and identity and must not be treated as production authentication or an identity-verification system.

## 8. Main application features

- Role-specific dashboard overview with statistics, project progress, and recent activity.
- Platform organization directory with organization type, status, member count, project count, search, and empty state.
- Platform user directory with name, email, role, organization, status, search, and empty state.
- Organization Owner projects, teams, members, and settings pages.
- Project Manager projects, tasks, milestones, and team pages.
- Team Member tasks, projects, and notifications pages.
- Admin audit-log and settings demonstration pages.
- New project form demonstration with reset, loading state, local validation success, and no database persistence.

All listed records are fictional demonstration data and are not connected to a production data source.

## 9. Forms and validation

The project form uses React Hook Form with `zodResolver(projectSchema)`. The schema trims and validates a project name (3–80 characters), description (maximum 300 characters), and priority (`low`, `medium`, or `high`). The submission message explicitly states that the validated form is a local demonstration and is not saved to a database.

The login schema validates the selected workspace role. Server action `demoLogin` rejects invalid role values and refuses demo authentication in production.

## 10. Responsive design

The UI uses Tailwind responsive utilities, fluid content widths, grid breakpoints, wrapping controls, mobile navigation drawer behavior, and horizontally scrollable data tables where tabular content needs a minimum width. The shell uses a fixed desktop sidebar and a mobile overlay/drawer below the large breakpoint. Automated tests do not replace manual viewport testing; the evidence report includes a checklist for screenshots and manual viewport confirmation.

## 11. Project folder structure

```text
WorkSphere/
├─ README.md
└─ apps/web/
   ├─ src/app/                 # App Router layouts and routes
   ├─ src/components/          # Shared shell, auth, and form components
   ├─ src/features/            # Dashboard, auth, projects, admin, workspace features
   ├─ src/lib/auth/             # JWT session and cookie handling
   ├─ src/lib/permissions/      # Role checks
   ├─ src/lib/navigation.ts     # Role navigation configuration
   ├─ src/types/                # Workspace and navigation types
   ├─ tests/setup.ts            # Testing Library setup
   ├─ package.json
   ├─ tsconfig.json
   └─ .env.example
```

## 12. Local setup

### Prerequisites

Install Node.js/npm compatible with the repository and use a terminal in `apps/web`. The exact Node version is not pinned in the inspected package manifest.

### Installation

```bash
cd apps/web
npm install
```

### Environment setup

Copy `.env.example` to `.env.local` and provide a generated 32-byte base64 value for `WORKSPHERE_SESSION_SECRET`. `WORKSPHERE_ENABLE_DEMO_AUTH` should remain `false` unless explicitly testing the development-only demo login in a non-production environment.

### Development server

```bash
npm run dev
```

Open `http://localhost:3000`. The README documents this local URL; no deployed URL was verified.

### Testing and production build

```bash
npm run lint
npx tsc --noEmit
npm run test
npm run build
```

## 13. Automated testing approach

The repository uses Vitest with a jsdom environment, Testing Library setup, and `@testing-library/jest-dom`. Current tests cover:

- `src/features/admin/admin-pages.test.tsx`: admin organizations and user directory rendering, filtering, and empty state.
- `src/features/auth/login-schema.test.ts`: login role schema behavior.
- `src/features/dashboard/dashboard-overview.test.tsx`: role-specific dashboard content and demo-data disclosure.
- `src/features/projects/project-form.test.tsx`: project form behavior and validation.
- `src/features/workspace/workspace-pages.test.tsx`: owner/manager/member shared workspace page rendering, filtering, and empty state.
- `src/lib/navigation.test.ts`: configured destinations for all roles.
- `src/lib/permissions/role-check.test.ts`: role authorization utility behavior.

The current run completed 37 tests across 7 test files.

## 14. Design decisions and known limitations

The implementation favors route-level role layouts and a shared workspace shell so authorization and navigation conventions are centralized. Feature modules hold page-specific behavior, while generic workspace directory views reduce repeated presentation code.

Known limitations:

- Data is static synthetic demonstration data.
- No persistent database or backend API is verified.
- The role selector is development-only demonstration authentication, not production identity management.
- No deployment or live URL was verified.
- No genuine browser screenshots were available for this submission package.
- Automated tests validate components and utilities but do not prove every browser viewport or authenticated manual path.

## 15. Repository and commit information

Repository: https://github.com/VikashITB/WorkSphere  
Verified local commit: `72611c95f840ab0b7ed0756e4d1e1a7ef65716eb`  
Commit subject: `Fix role-based workspace navigation routes`  
Commit author: Vikash Gupta  
Commit date recorded locally: 30 November 2026, 00:20:37 +0530

The commit hash and subject are local Git evidence. A remote branch, pull request, deployment, or GitHub page contents were not independently fetched during document generation.
