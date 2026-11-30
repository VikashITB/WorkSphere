# Web test audit

The web suite contains 39 test cases across seven files. Fifteen are trivial render-only assertions; the remaining 24 assert behavior or data transformations.

| File | Test name | Assertion | Classification |
|---|---|---|---|
| `src/features/workspace/workspace-pages.test.tsx` | `renders the projects page` | Projects heading is present | Trivial/render-only |
| same | `renders the teams page` | Teams heading is present | Trivial/render-only |
| same | `renders the members page` | Members heading is present | Trivial/render-only |
| same | `renders the tasks page` | Tasks heading is present | Trivial/render-only |
| same | `renders the milestones page` | Milestones heading is present | Trivial/render-only |
| same | `renders the team page` | Team heading is present | Trivial/render-only |
| same | `renders the notifications page` | Notifications heading is present | Trivial/render-only |
| same | `renders the settings page` | Settings heading is present | Trivial/render-only |
| same | `filters workspace records and reports empty results` | Member search hides nonmatches and shows empty state | Behavioral |
| same | `opens, validates, submits, and closes the project form` | Dialog opens, invalid submit shows validation, valid submit adds project, close removes dialog | Behavioral |
| same | `confirms deletion, preserves on cancel, and shows the empty state` | Cancel preserves a project; confirmed deletes remove all projects and show status/empty state | Behavioral |
| `src/features/projects/project-form.test.tsx` | `renders all required form fields` | Name, description, and priority controls exist | Trivial/render-only |
| same | `rejects an empty project name` | Empty submit shows minimum-length error | Behavioral |
| same | `rejects a project name shorter than 3 characters` | Two-character name shows validation error | Behavioral |
| same | `rejects descriptions longer than 300 characters` | Oversized description shows validation error | Behavioral |
| same | `accepts valid project details` | Valid submit shows success status and invokes logging | Behavioral |
| same | `resets the form fields` | Reset clears the entered name | Behavioral |
| `src/features/dashboard/dashboard-overview.test.tsx` | `renders the correct dashboard for platform_admin` | Platform overview heading is present | Trivial/render-only |
| same | `renders the correct dashboard for organization_owner` | Organization overview heading is present | Trivial/render-only |
| same | `renders the correct dashboard for project_manager` | Project management heading is present | Trivial/render-only |
| same | `renders the correct dashboard for team_member` | My workspace heading is present | Trivial/render-only |
| same | `clearly identifies demonstration data` | Sample-data badge is present | Trivial/render-only |
| same | `renders the workspace statistics section` | Statistics region is present | Trivial/render-only |
| `src/features/auth/login-schema.test.ts` | `accepts a valid platform administrator role` | Valid role parses successfully | Behavioral |
| same | `accepts all four supported roles` | All supported role values parse successfully | Behavioral |
| same | `rejects an unsupported role` | Unknown role fails parsing | Behavioral |
| same | `rejects a missing role` | Missing role fails parsing | Behavioral |
| same | `rejects a null role` | Null role fails parsing | Behavioral |
| `src/features/admin/admin-pages.test.tsx` | `renders organizations and filters them` | Organization search keeps Bright Labs and removes Acme | Behavioral |
| same | `renders user directory and shows an empty state` | User search shows the no-match state | Behavioral |
| `src/lib/navigation.test.ts` | `uses implemented admin destinations` | Platform-admin links match the configured routes | Behavioral |
| same | `keeps every organization_owner destination explicit` | Owner links match the configured routes | Behavioral |
| same | `keeps every project_manager destination explicit` | Manager links match the configured routes | Behavioral |
| same | `keeps every team_member destination explicit` | Member links match the configured routes | Behavioral |
| `src/lib/permissions/role-check.test.ts` | `allows a matching administrator role` | Matching role is allowed | Behavioral |
| same | `denies a team member access to the administrator role` | Member role is denied admin access | Behavioral |
| same | `denies a project manager access to the owner role` | Manager role is denied owner access | Behavioral |
| same | `allows a role explicitly included in multiple permitted roles` | Explicitly permitted manager role is allowed | Behavioral |
| same | `denies access when no roles are permitted` | Empty permission list denies access | Behavioral |

## Required tests that cannot be added honestly

The current web application has no task-edit component, task API client, PATCH submission, 409 response handling, conflict banner, or "reload latest" action. Its manager/member task pages render static demonstration records through `WorkspacePage`. Adding a test for the requested 409/reload behavior or task-edit validation would require first adding that product behavior, which violates the instruction not to add product features. The existing project-form validation tests are real behavioral tests, but they are not task-edit tests.
