# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Internal SEO team members at one organization, across four roles:

- **Worker** (e.g., SEO specialists, web developer): executes assigned and self-assigned tasks daily on desktop and mobile; needs immediate clarity on what is due, what is blocked, and one-tap status updates.
- **Team Lead (TL)**: assigns tasks across the SEO team, monitors team-wide progress and completion analytics, and reviews teammates' workloads (with TL self-assigned tasks locked as view-only to other TLs).
- **Owner / Manager**: oversees all SEO team tasks (including TL self-assigned tasks), monitors team analytics, and holds full visibility and override control.
- **Admin** (standalone `admin` role or `is_admin` flag on top of any role): adds, edits, and removes team members, toggles per-worker `can_assign_others` task delegation permission, and inspects the collapsible reporting hierarchy.

## Product Purpose

**Plano** is an internal project management tool with Employee ID authentication, role-scoped task visibility and assignment, priority and status tracking (`To do`, `In progress`, `Blocked`, `Done`), due-date scheduling, estimated effort tracking, team completion analytics, and Admin roster management.

Success means every teammate can open the app throughout the workday and immediately see what belongs to them, what is urgent or blocked, and update or assign tasks accurately with zero confusion about permissions.

## Positioning

A focused, role-governed internal workspace without email/OAuth sign-up friction, multi-app bloat, or ambiguous permissions: Employee ID login maps directly to reporting hierarchy, assignment rules, and visibility controls enforced server-side.

## Operating Context

- Used daily during work hours on desktop browsers and mobile phones.
- Three primary routes: `/login` (Employee ID + password sign-in), `/dashboard` (role-gated TailAdmin-style analytics for TL/Owner-Manager plus Kanban/List task board and task creation), and `/admin` (collapsible reporting hierarchy, add/edit/remove members, per-user assignment permission).
- Server actions, MongoDB collections (`profiles`, `tasks`, `team_settings`), HMAC session cookies, and role/visibility enforcement remain unchanged; the UI/UX layer is being rebuilt.

## Capabilities and Constraints

- **Preserve intact:** Next.js App Router structure, MongoDB database layer, `src/app/actions/*` server actions (`login`, `logout`, `createTask`, `updateTaskStatus`, `saveTaskCompletionDetails`, `createEmployee`, `updateEmployee`, `deleteEmployee`), and `src/lib/*` auth/session/db rules.
- **Role-specific behaviors to surface clearly in UI:**
  - `admin`-only accounts redirect from `/dashboard` to `/admin` and have no task board; users with `is_admin` plus another role need clear access to both `/admin` and `/dashboard`, and every authenticated page needs sign-out access.
  - Workers see only tasks assigned to them; if a Worker's per-user `can_assign_others` is off, they can only self-assign.
  - A Worker's self-assigned task is view-only for Team Leads (only the Worker themselves or an Owner/Manager can change it); tasks assigned by a Team Lead can be updated by both the assignee and the Team Lead.
  - A Team Lead's self-assigned task is view-only for Team Leads and editable only by Owner/Manager.
  - Tasks support optional estimated time (`estimated_minutes`) set during task creation, plus multiple deliverable URLs (`completion_links`) and a short completion note (`completion_note`) attached when marking tasks Done.
  - Users carry a system access `role` (`worker`, `tl`, `owner_manager`, `admin`) plus an optional free-text specialty/title (`job_title`, e.g., `Web Developer`, `Technical SEO Specialist`).
  - Analytics reflect all team tasks regardless of `tl_sees_self_assigned` board filtering.
- **Existing visual system:** Currently documented in `DESIGN.md` (to be replaced by this redesign).

## Product Principles

1. **Clarity of ownership first:** Every task must make assignee, assigner (or self-assigned), priority, due date, and editability unmistakable at a glance.
2. **Role boundaries stay legible:** Locked tasks, self-assignment restrictions, and admin-only controls explain themselves inline without trial-and-error errors.
3. **Speed over ceremony:** Creating a task, filtering a queue, or advancing status takes minimal clicks on both desktop and mobile.
4. **Honest operational density:** Show real numbers, dates, and status groups cleanly without decorative filler.

