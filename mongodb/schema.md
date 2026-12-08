# MongoDB collections

MongoDB is schemaless, so there's no SQL file to run — `scripts/init-db.mjs`
creates the indexes below (and runs the one-time data migrations noted under
each collection) — and the app creates documents as it goes. This file just
documents the shape each collection's documents are expected to have.

## `profiles`

One document per person.

| field | type | notes |
|---|---|---|
| `_id` | ObjectId | auto-generated |
| `employee_id` | string | as typed by the admin, shown in the UI (e.g. `"EMP001"`) |
| `employee_id_lower` | string | lowercased; **unique index**, used to look up accounts at login |
| `password_hash` | string | bcrypt hash, never the plaintext password |
| `name` | string | |
| `team` | `"seo" \| "social_media"` | currently always `"seo"` |
| `role` | `"owner_manager" \| "tl" \| "worker" \| "admin"` | `"admin"` is a dedicated, non-working role (see below) |
| `is_admin` | boolean | can add new team members at `/admin`; kept alongside `role: "admin"` for backward compatibility with older checks |
| `created_at` | Date | |

**Migration (`scripts/init-db.mjs`):** any profile that was `role:
"owner_manager"` with `is_admin: true` (the only way to get admin rights
before `"admin"` existed as its own role) is migrated to `role: "admin"`,
keeping `is_admin: true`. An `"admin"` account is redirected straight to
`/admin`, never appears in task-assignment dropdowns, and can't be assigned
tasks — add a separate Owner/Manager account from `/admin` for day-to-day
team management if the migrated account was also doing that work.

The old per-profile `tl_sees_self_assigned` field has been removed — see
`team_settings` below.

## `tasks`

| field | type | notes |
|---|---|---|
| `_id` | ObjectId | auto-generated |
| `title` | string | |
| `team` | `"seo" \| "social_media"` | |
| `assigned_to` | ObjectId \| null | references `profiles._id` |
| `assigned_by` | ObjectId \| null | references `profiles._id` |
| `is_self_assigned` | boolean | |
| `status` | `"todo" \| "in_progress" \| "done"` | |
| `priority` | `"low" \| "medium" \| "high" \| "urgent"` | |
| `due_date` | string \| null | `"YYYY-MM-DD"` or `"YYYY-MM-DDTHH:mm"` (from `<input type="datetime-local">`), not a Date, to avoid timezone conversion |
| `created_at` | Date | |
| `completed_at` | Date \| null | |

There are no relational joins in MongoDB, so `assignee`/`assigner` on a `Task`
are filled in application code (`src/app/dashboard/page.tsx`) by matching
`assigned_to`/`assigned_by` against the team's `profiles` fetched in the same
request — not stored in the document itself.

**Permission rules enforced server-side (`src/app/actions/tasks.ts`):**
- Workers can only update the status of tasks assigned to them.
- A Team Lead's own self-assigned task is view-only for every Team Lead
  (status `<select>` disabled in the UI, and the server action rejects the
  update too) — only an Owner/Manager can change it.
- Tasks can't be assigned to an `"admin"`-role profile.

## `team_settings`

One document per team — replaces the old per-profile `tl_sees_self_assigned`
field, and adds a new team-wide setting. Keyed by `team` itself as `_id`
(there's exactly one row per team).

| field | type | notes |
|---|---|---|
| `_id` | `"seo" \| "social_media"` | the team this row applies to |
| `tl_sees_self_assigned` | boolean | if false, self-assigned tasks are hidden from the TL/Owner-Manager board (analytics still see everything) |
| `workers_can_assign_others` | boolean | default `false`; when `true`, Workers get the same "Assign to" dropdown Team Leads have, toggled from `/admin` |

**Migration (`scripts/init-db.mjs`):** for each team found in `profiles`, if
no `team_settings` row exists yet, one is created from an existing profile's
`tl_sees_self_assigned` value (defaulting to `true`), with
`workers_can_assign_others: false`.

## Indexes (`scripts/init-db.mjs`)

- `profiles.employee_id_lower` — unique
- `tasks.team` + `tasks.created_at` (compound) — the dashboard's main query
- `tasks.assigned_to` — the worker visibility filter
- `team_settings._id` — unique by default (it's the document's `_id`)

## Access control

Unlike Supabase, there is no Row Level Security here — all authorization
(who can see which tasks, who can add/edit/remove team members, who can
change a task's status) is enforced in the Server Actions and Server
Components under `src/app/`.

On the dashboard, Employees can see tasks assigned to them and tasks they
assigned to teammates, so they can track delegated work through completion.
The assignee alone can update an Employee task's status; its assigner can view
the status and delete the task they created.


### Task deletion audit

Tasks are soft-deleted atomically: deleted_at is a Date; deletion stores actor_id, actor_name, actor_role (at deletion), and assignee_name. Existing records without deleted_at are active. Active reads and edits filter deleted_at: null. The original assigner alone can delete. Team Leads can read worker deletion events; Owner/Managers can read all task-role deletion events in their own team. Audit snapshots survive profile removal. No migration can restore previously hard-deleted tasks.
