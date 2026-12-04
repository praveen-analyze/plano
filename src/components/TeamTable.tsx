"use client";

import { useState, useTransition } from "react";
import type { Profile, Role, Team } from "@/lib/types";
import { roleLabel, teamLabel } from "@/lib/labels";
import { deleteEmployee, updateEmployee } from "@/app/actions/admin";
import Avatar from "@/components/Avatar";
import { AlertIcon, EditIcon, TrashIcon } from "@/components/Icons";
import SelectMenu, { type SelectOption } from "@/components/SelectMenu";

const ROLE_OPTIONS: Role[] = ["worker", "tl", "owner_manager", "admin"];
const TEAM_OPTIONS: Team[] = ["seo", "social_media"];

const ROLE_SELECT_OPTIONS: SelectOption[] = ROLE_OPTIONS.map((r) => ({
  value: r,
  label: roleLabel(r),
}));

const TEAM_SELECT_OPTIONS: SelectOption[] = TEAM_OPTIONS.map((t) => ({
  value: t,
  label: teamLabel(t),
}));

function EditEmployeeForm({
  profile,
  isSaving,
  onSubmit,
  onCancel,
  idPrefix,
}: {
  profile: Profile;
  isSaving: boolean;
  onSubmit: (formData: FormData) => void;
  onCancel: () => void;
  idPrefix: string;
}) {
  const [role, setRole] = useState<string>(profile.role);
  const [team, setTeam] = useState<string>(profile.team);
  const [isAdminChecked, setIsAdminChecked] = useState(profile.is_admin);
  const [canAssignOthers, setCanAssignOthers] = useState(profile.can_assign_others);
  const isAdminRole = role === "admin";
  const isWorkerRole = role === "worker";

  return (
    <form action={onSubmit} className="space-y-3">
      <input type="hidden" name="profile_id" value={profile.id} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label
            htmlFor={`${idPrefix}-name`}
            className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1"
          >
            Name
          </label>
          <input
            id={`${idPrefix}-name`}
            name="name"
            defaultValue={profile.name}
            required
            maxLength={100}
            className="ta-input h-9 text-base sm:text-sm"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-job-title`}
            className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1"
          >
            Specialty / Title
          </label>
          <input
            id={`${idPrefix}-job-title`}
            name="job_title"
            defaultValue={profile.job_title}
            maxLength={80}
            placeholder="e.g. Web Developer"
            className="ta-input h-9 text-base sm:text-sm"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-team`}
            className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1"
          >
            Team
          </label>
          <SelectMenu
            id={`${idPrefix}-team`}
            name="team"
            value={team}
            onChange={setTeam}
            options={TEAM_SELECT_OPTIONS}
            size="sm"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-role`}
            className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1"
          >
            Access role
          </label>
          <SelectMenu
            id={`${idPrefix}-role`}
            name="role"
            value={role}
            onChange={setRole}
            options={ROLE_SELECT_OPTIONS}
            size="sm"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-email`}
            className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1"
          >
            Email
          </label>
          <input
            id={`${idPrefix}-email`}
            name="email"
            type="email"
            defaultValue={profile.email}
            maxLength={120}
            placeholder="name@company.com"
            className="ta-input h-9 text-base sm:text-sm"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-phone`}
            className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1"
          >
            Phone
          </label>
          <input
            id={`${idPrefix}-phone`}
            name="phone"
            type="tel"
            defaultValue={profile.phone}
            maxLength={40}
            placeholder="+91 98765 43210"
            className="ta-input h-9 text-base sm:text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor={`${idPrefix}-location`}
            className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1"
          >
            Location
          </label>
          <input
            id={`${idPrefix}-location`}
            name="location"
            defaultValue={profile.location}
            maxLength={100}
            placeholder="e.g. Bengaluru, India"
            className="ta-input h-9 text-base sm:text-sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-4">
          {isWorkerRole && (
            <label
              htmlFor={`${idPrefix}-can-assign`}
              className="flex items-center gap-2 text-xs font-medium text-[var(--ta-ink-secondary)] cursor-pointer"
            >
              <input
                id={`${idPrefix}-can-assign`}
                type="checkbox"
                name="can_assign_others"
                checked={canAssignOthers}
                onChange={(e) => setCanAssignOthers(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--ta-border-strong)] accent-[var(--ta-brand)]"
              />
              Can assign to teammates
            </label>
          )}

          <label
            htmlFor={`${idPrefix}-is-admin`}
            className="flex items-center gap-2 text-xs font-medium text-[var(--ta-ink-secondary)] cursor-pointer"
          >
            <input
              id={`${idPrefix}-is-admin`}
              type="checkbox"
              name="is_admin"
              checked={isAdminRole || isAdminChecked}
              onChange={(e) => setIsAdminChecked(e.target.checked)}
              disabled={isAdminRole}
              className="h-4 w-4 rounded border-[var(--ta-border-strong)] accent-[var(--ta-brand)]"
            />
            {isAdminRole ? "Admin (required)" : "Admin access"}
          </label>
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-[var(--ta-brand)] text-white text-xs font-medium px-3.5 py-2 hover:bg-[var(--ta-brand-hover)] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {isSaving ? "Saving..." : "Save"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[var(--ta-border)] bg-[var(--ta-surface)] text-xs font-medium text-[var(--ta-ink-secondary)] px-3.5 py-2 hover:bg-[var(--ta-surface-subtle)] transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </form>
  );
}

export default function TeamTable({ team }: { team: Profile[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isSaving, setIsSaving] = useState(false);

  async function handleUpdate(formData: FormData) {
    if (isSaving) return;
    setIsSaving(true);
    setError(null);
    const result = await updateEmployee(formData);
    if (result?.error) {
      setError(result.error);
    } else {
      setEditingId(null);
    }
    setIsSaving(false);
  }

  function handleConfirmDelete(profile: Profile) {
    setError(null);
    startTransition(async () => {
      const result = await deleteEmployee(profile.id);
      setConfirmDeleteId(null);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div>
      {error && (
        <div
          role="alert"
          className="mb-3 flex items-start gap-2 rounded-xl border border-[var(--ta-blocked-border)] bg-[var(--ta-blocked-wash)] px-3.5 py-2.5 text-xs text-[var(--ta-blocked)]"
        >
          <AlertIcon className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="ta-card overflow-hidden">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--ta-border)] bg-[var(--ta-surface)] text-left text-xs text-[var(--ta-ink-muted)]">
                <th className="px-6 py-4 font-medium">Employee ID</th>
                <th className="px-6 py-4 font-medium">Member</th>
                <th className="px-6 py-4 font-medium">Access</th>
                <th className="px-6 py-4 font-medium">Team</th>
                <th className="px-6 py-4 font-medium">Permissions</th>
                <th className="px-6 py-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ta-border-subtle)]">
              {team.map((p) =>
                editingId === p.id ? (
                  <tr key={p.id} className="bg-[var(--ta-canvas)]">
                    <td colSpan={6} className="px-6 py-4">
                      <EditEmployeeForm
                        profile={p}
                        isSaving={isSaving}
                        onSubmit={handleUpdate}
                        onCancel={() => setEditingId(null)}
                        idPrefix={`desk-edit-${p.id}`}
                      />
                    </td>
                  </tr>
                ) : (
                  <tr
                    key={p.id}
                    className="hover:bg-[var(--ta-surface-hover)] transition-colors"
                  >
                    <td className="px-6 py-4 text-[var(--ta-ink)] font-semibold text-sm tabular-nums whitespace-nowrap">
                      {p.employee_id}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={p.name} src={p.avatar_url} size="md" />
                        <div className="min-w-0">
                          <div className="font-medium text-[var(--ta-ink)] truncate">
                            {p.name}
                          </div>
                          <div className="text-xs text-[var(--ta-ink-muted)] truncate">
                            {p.email || p.job_title || roleLabel(p.role)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-[var(--ta-ink-secondary)] whitespace-nowrap">
                      {roleLabel(p.role)}
                    </td>
                    <td className="px-6 py-4 text-[var(--ta-ink-secondary)] whitespace-nowrap">
                      {teamLabel(p.team)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {p.is_admin && (
                          <span className="inline-flex items-center rounded-full bg-[var(--ta-done-wash)] px-2.5 py-0.5 text-xs font-medium text-[var(--ta-done)]">
                            Admin
                          </span>
                        )}
                        {p.role === "worker" && (
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              p.can_assign_others
                                ? "bg-[var(--ta-done-wash)] text-[var(--ta-done)]"
                                : "bg-[var(--ta-warn-wash)] text-[var(--ta-warn)]"
                            }`}
                          >
                            {p.can_assign_others ? "Can assign" : "Self-only"}
                          </span>
                        )}
                        {!p.is_admin && p.role !== "worker" && (
                          <span className="inline-flex items-center rounded-full bg-[var(--ta-brand-wash)] px-2.5 py-0.5 text-xs font-medium text-[var(--ta-brand)]">
                            Full access
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      {confirmDeleteId === p.id ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="text-xs text-[var(--ta-blocked)]">
                            Remove?
                          </span>
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(p)}
                            disabled={isPending}
                            className="rounded-lg bg-[var(--ta-blocked)] px-2.5 py-1 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
                          >
                            {isPending ? "..." : "Yes"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-xs font-medium text-[var(--ta-ink-secondary)] hover:underline cursor-pointer"
                          >
                            No
                          </button>
                        </span>
                      ) : (
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(p.id);
                              setConfirmDeleteId(null);
                            }}
                            aria-label={`Edit ${p.name}`}
                            title={`Edit ${p.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ta-ink-muted)] hover:bg-[var(--ta-surface-subtle)] hover:text-[var(--ta-brand)] transition-colors cursor-pointer"
                          >
                            <EditIcon className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(p.id)}
                            disabled={isPending}
                            aria-label={`Delete ${p.name}`}
                            title={`Delete ${p.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ta-ink-muted)] hover:bg-[var(--ta-blocked-wash)] hover:text-[var(--ta-blocked)] transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              )}

              {team.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-sm text-[var(--ta-ink-muted)]"
                  >
                    No team members yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <ul className="md:hidden divide-y divide-[var(--ta-border-subtle)]">
          {team.map((p) => (
            <li key={p.id} className="p-4">
              {editingId === p.id ? (
                <EditEmployeeForm
                  profile={p}
                  isSaving={isSaving}
                  onSubmit={handleUpdate}
                  onCancel={() => setEditingId(null)}
                  idPrefix={`mob-edit-${p.id}`}
                />
              ) : (
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={p.name} src={p.avatar_url} size="sm" />
                      <div>
                        <div className="text-sm font-semibold text-[var(--ta-ink)]">
                          {p.name}
                        </div>
                        <div className="font-mono text-xs text-[var(--ta-ink-muted)] mt-0.5">
                          {p.employee_id} · {roleLabel(p.role)}
                          {p.job_title ? ` · ${p.job_title}` : ""}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {p.role === "worker" && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            p.can_assign_others
                              ? "bg-[var(--ta-brand-wash)] text-[var(--ta-brand)]"
                              : "bg-[var(--ta-surface-subtle)] text-[var(--ta-ink-muted)]"
                          }`}
                        >
                          {p.can_assign_others ? "Can assign" : "Self-only"}
                        </span>
                      )}
                      {p.is_admin && (
                        <span className="rounded-full bg-[var(--ta-brand-wash)] px-2.5 py-0.5 text-xs font-medium text-[var(--ta-brand)]">
                          Admin
                        </span>
                      )}
                    </div>
                  </div>

                  {confirmDeleteId === p.id ? (
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-xs text-[var(--ta-blocked)]">
                        Remove {p.name}?
                      </span>
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(p)}
                        disabled={isPending}
                        className="rounded-lg bg-[var(--ta-blocked)] px-2.5 py-1 text-xs font-medium text-white cursor-pointer"
                      >
                        {isPending ? "Removing..." : "Confirm"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-xs font-medium text-[var(--ta-ink-secondary)] px-2 py-1 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-4 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(p.id);
                          setConfirmDeleteId(null);
                        }}
                        className="text-xs font-semibold text-[var(--ta-brand)] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(p.id)}
                        disabled={isPending}
                        className="text-xs font-semibold text-[var(--ta-blocked)] hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              )}
            </li>
          ))}
          {team.length === 0 && (
            <li className="px-4 py-8 text-center text-sm text-[var(--ta-ink-muted)]">
              No team members yet.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
