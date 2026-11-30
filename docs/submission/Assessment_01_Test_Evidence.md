# WorkSphere

## Assessment 01 — Test Evidence

**Submitted by:** Vikash Kumar Gupta  
**Repository:** https://github.com/VikashITB/WorkSphere  
**Verification date:** 30 November 2026 (Asia/Calcutta)

---

## Table of contents

1. Evidence scope
2. Validation summary
3. Command evidence
4. Test files and coverage
5. Screenshot evidence
6. Browser verification checklist
7. Responsive viewport checklist
8. Repository and commit evidence
9. Known limitations

## 1. Evidence scope

This report records validation executed locally from `apps/web` against the inspected repository state. It separates automated command evidence from manual browser evidence. Two user-supplied screenshots are included; no other browser captures are claimed.

## 2. Validation summary

| Check | Result | Evidence |
|---|---|---|
| ESLint | Passed | `npm.cmd run lint` completed with exit code 0 and no warnings |
| TypeScript | Passed | `npx.cmd tsc --noEmit` completed with exit code 0 |
| Automated tests | Passed | 7 test files, 37 tests passed |
| Production build | Passed | `npm.cmd run build` completed successfully |
| Route generation | Passed at build level | Build manifest listed 26 application routes |
| Browser screenshots | Partial | Two genuine user-supplied captures attached; additional route coverage remains pending |

## 3. Command evidence

Commands were run from `C:\Users\ASUS\WorkSphere\apps\web`. Windows PowerShell execution policy prevented direct `npm`/`npx` script shims, so the equivalent executable shims were used: `npm.cmd` and `npx.cmd`.

### Lint

```text
npm.cmd run lint
> web@0.1.0 lint
> eslint

exit code: 0
```

### TypeScript

```text
npx.cmd tsc --noEmit
exit code: 0
```

### Tests

```text
npm.cmd run test
Test Files  7 passed (7)
Tests       37 passed (37)
exit code: 0
```

### Production build

```text
npm.cmd run build
Compiled successfully
Running TypeScript ... Finished TypeScript
Generating static pages ... 26/26
exit code: 0
```

The build route manifest included `/admin/*`, `/owner/*`, `/manager/*`, `/member/*`, `/login`, `/unauthorized`, and the root route. Build success confirms route compilation and registration, not authenticated browser behavior.

## 4. Test files and coverage

| Test file | Verified coverage |
|---|---|
| `src/features/admin/admin-pages.test.tsx` | Organizations and User Directory headings, demo rows, search filtering, empty state |
| `src/features/auth/login-schema.test.ts` | Login role schema validation |
| `src/features/dashboard/dashboard-overview.test.tsx` | Four role dashboards, statistics region, demo-data disclosure |
| `src/features/projects/project-form.test.tsx` | Project form rendering and validation interactions |
| `src/features/workspace/workspace-pages.test.tsx` | Projects, teams, members, tasks, milestones, team, notifications, settings rendering; member filtering and empty state |
| `src/lib/navigation.test.ts` | Platform Admin, Owner, Manager, and Member navigation destinations |
| `src/lib/permissions/role-check.test.ts` | Allowed/denied role utility behavior |

## 5. Screenshot evidence

Four genuine screenshots supplied for this evidence package are attached in `docs/submission/screenshots/` and embedded in the PDF:

1. `member-dashboard-desktop.png` — Team Member dashboard at `/member/dashboard`, desktop browser viewport, captured 24 November 2026.
2. `admin-dashboard-mobile-devtools.png` — Platform Administrator dashboard at `/admin/dashboard`, responsive 390×844 viewport with Chrome DevTools visible, captured 29 November 2026.
3. `owner-dashboard-desktop.png` — Organization Owner dashboard at `/owner/dashboard`, desktop browser viewport, captured 30 November 2026.
4. `manager-projects-desktop.png` — Project Manager Projects page at `/manager/projects`, desktop browser viewport, captured 30 November 2026.

The supplied screenshots demonstrate all four role shells, role-specific dashboard/content pages, responsive rendering, search UI, and the visible sample-data disclosure. They do not cover every route or viewport.

Additional screenshots recommended for a complete submission evidence package:

1. Login/development demonstration screen with the demo-auth warning visible.
2. Platform Administrator organization or user directory.
3. Organization Owner dashboard and one organization management page.
4. Project Manager task or milestone page.
5. Team Member tasks or notifications page.
6. A narrow mobile viewport showing the opened responsive sidebar drawer.

Each supplied image should be a genuine capture from the local app, labeled with role, route, viewport, and capture date. Do not include cookies, secrets, `.env.local`, or private credentials.

## 6. Browser verification checklist

The following checklist is prepared but was not manually executed in this environment:

| Role | Route | Expected result | Manual status |
|---|---|---|---|
| Platform Administrator | `/admin/dashboard` | Dashboard renders | Not captured |
| Platform Administrator | `/admin/organizations` | Organization directory renders | Not captured |
| Platform Administrator | `/admin/users` | User directory renders | Not captured |
| Platform Administrator | `/admin/audit-logs` | Audit Logs view renders | Not captured |
| Platform Administrator | `/admin/settings` | Settings view renders | Not captured |
| Organization Owner | `/owner/dashboard` | Owner dashboard renders | Not captured |
| Organization Owner | `/owner/projects` | Projects view renders | Not captured |
| Organization Owner | `/owner/teams` | Teams view renders | Not captured |
| Organization Owner | `/owner/members` | Members view renders | Not captured |
| Organization Owner | `/owner/settings` | Settings view renders | Not captured |
| Project Manager | `/manager/dashboard` | Manager dashboard renders | Not captured |
| Project Manager | `/manager/projects` | Projects view renders | Not captured |
| Project Manager | `/manager/tasks` | Tasks view renders | Not captured |
| Project Manager | `/manager/milestones` | Milestones view renders | Not captured |
| Project Manager | `/manager/team` | Team view renders | Not captured |
| Team Member | `/member/dashboard` | Member dashboard renders | Not captured |
| Team Member | `/member/tasks` | Tasks view renders | Not captured |
| Team Member | `/member/projects` | Projects view renders | Not captured |
| Team Member | `/member/notifications` | Notifications view renders | Not captured |

For each role, also verify an unauthenticated request redirects to `/login`, and a session from a different role redirects to `/unauthorized`. The route layouts call `ProtectedWorkspace`, but these redirects were not browser-captured for this report.

## 7. Responsive viewport checklist

Manual captures are still required at representative viewports:

| Viewport | Areas to check | Status |
|---|---|---|
| 1440×900 desktop | Sidebar, dashboard grids, tables | Not captured |
| 1024×768 tablet | Content wrapping, navigation spacing | Not captured |
| 390×844 mobile | Drawer navigation, cards, filters, no horizontal page overflow | Not captured |

The code uses Tailwind breakpoints, a mobile navigation drawer in `WorkspaceShell`, wrapping controls, and scrollable table containers. These are implementation observations, not manual screenshot evidence.

## 8. Repository and commit evidence

Repository URL supplied for the assessment: https://github.com/VikashITB/WorkSphere  
Local Git commit: `72611c95f840ab0b7ed0756e4d1e1a7ef65716eb`  
Commit subject: `Fix role-based workspace navigation routes`  
Author: Vikash Gupta  
Local commit time: 30 November 2026, 00:20:37 +0530

The hash and commit metadata were read from the local Git repository. The remote repository page, branch status, pull request, deployment, and live URL were not independently verified.

## 9. Known limitations

- Evidence is local and current as of the verification date.
- Synthetic demo data is used throughout the UI.
- Demo authentication is disabled in production and does not verify real credentials.
- No database, persistence, live API, deployment, or production backend integration was verified.
- Screenshots and manual browser results are pending and must be supplied separately if Tayana Academy requires them.
- The current route build check proves compilation and route registration, not complete end-to-end authorization behavior.
