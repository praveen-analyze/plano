"use client";

import { useState } from "react";
import { createEmployee } from "@/app/actions/admin";
import { AlertIcon, CheckIcon, CloseIcon, PlusIcon } from "@/components/Icons";
import SelectMenu, { type SelectOption } from "@/components/SelectMenu";

const ROLE_SELECT_OPTIONS: SelectOption[] = [
  { value: "worker", label: "Employee", hint: "Standard team member" },
  { value: "tl", label: "Team lead", hint: "Can assign & oversee team" },
  { value: "owner_manager", label: "Owner / Manager", hint: "Full oversight & analytics" },
  { value: "admin", label: "Admin", hint: "Manages team accounts" },
];

export default function AdminForm() {
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [role, setRole] = useState("worker");
  const [isAdminChecked, setIsAdminChecked] = useState(false);
  const [canAssignOthers, setCanAssignOthers] = useState(false);
  const isAdminRole = role === "admin";
  const isWorkerRole = role === "worker";

  async function handleSubmit(formData: FormData) {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    setSuccess(false);
    const result = await createEmployee(formData);
    if (result?.error) {
      setError(result.error);
    } else {
      setSuccess(true);
      setShowForm(false);
      setRole("worker");
      setIsAdminChecked(false);
      setCanAssignOthers(false);
    }
    setIsSubmitting(false);
  }

  function toggleForm() {
    setShowForm((s) => !s);
    setRole("worker");
    setIsAdminChecked(false);
    setCanAssignOthers(false);
    setError(null);
  }

  return (
    <section aria-labelledby="add-member-heading">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 id="add-member-heading" className="text-base font-semibold text-[var(--ta-ink)]">
          Team Members
        </h2>
        <button
          type="button"
          onClick={toggleForm}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
            showForm
              ? "border border-[var(--ta-border)] bg-[var(--ta-surface)] text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)]"
              : "bg-[var(--ta-brand)] text-white hover:bg-[var(--ta-brand-hover)]"
          }`}
        >
          {showForm ? (
            <>
              <CloseIcon className="h-4 w-4" />
              <span>Cancel</span>
            </>
          ) : (
            <>
              <PlusIcon className="h-4 w-4" />
              <span>New User</span>
            </>
          )}
        </button>
      </div>

      {success && !showForm && (
        <div
          role="status"
          className="mb-3 inline-flex items-center gap-2 rounded-xl border border-[var(--ta-done-border)] bg-[var(--ta-done-wash)] px-3.5 py-2 text-xs font-medium text-[var(--ta-done)]"
        >
          <CheckIcon className="h-3.5 w-3.5" />
          <span>Team member added.</span>
        </div>
      )}

      {showForm && (
        <div className="ta-card p-5 sm:p-6">
          <h3 className="text-base font-semibold text-[var(--ta-ink)] mb-4 pb-3 border-b border-[var(--ta-border-subtle)]">
            Add a Team Member
          </h3>
          <form action={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="new-user-emp-id"
                className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
              >
                Employee ID
              </label>
              <input
                id="new-user-emp-id"
                name="employee_id"
                required
                maxLength={40}
                placeholder="e.g. EMP002"
                className="ta-input font-mono text-base sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="new-user-name"
                className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
              >
                Name
              </label>
              <input
                id="new-user-name"
                name="name"
                required
                maxLength={100}
                placeholder="e.g. Priya Sharma"
                className="ta-input text-base sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="new-user-role"
                className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
              >
                Access role
              </label>
              <SelectMenu
                id="new-user-role"
                name="role"
                value={role}
                onChange={setRole}
                options={ROLE_SELECT_OPTIONS}
              />
            </div>

            <div>
              <label
                htmlFor="new-user-job-title"
                className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
              >
                Specialty / Job role (type any role)
              </label>
              <input
                id="new-user-job-title"
                name="job_title"
                list="job-title-suggestions"
                maxLength={80}
                placeholder="e.g. Web Developer, Technical SEO, Content Writer"
                className="ta-input text-base sm:text-sm"
              />
              <datalist id="job-title-suggestions">
                <option value="Web Developer" />
                <option value="Technical SEO Specialist" />
                <option value="Content Strategist" />
                <option value="Link Builder" />
                <option value="SEO Analyst" />
                <option value="On-Page SEO Specialist" />
              </datalist>
            </div>

            <div>
              <label
                htmlFor="new-user-email"
                className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
              >
                Email address (optional)
              </label>
              <input
                id="new-user-email"
                name="email"
                type="email"
                maxLength={120}
                placeholder="e.g. priya@company.com"
                className="ta-input text-base sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="new-user-phone"
                className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
              >
                Phone (optional)
              </label>
              <input
                id="new-user-phone"
                name="phone"
                type="tel"
                maxLength={40}
                placeholder="e.g. +91 98765 43210"
                className="ta-input text-base sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="new-user-location"
                className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
              >
                Location (optional)
              </label>
              <input
                id="new-user-location"
                name="location"
                maxLength={100}
                placeholder="e.g. Bengaluru, India"
                className="ta-input text-base sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="new-user-password"
                className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
              >
                Starting password
              </label>
              <input
                id="new-user-password"
                name="password"
                type="password"
                required
                minLength={4}
                placeholder="Shared with them directly"
                className="ta-input text-base sm:text-sm"
              />
            </div>

            <div className="col-span-1 sm:col-span-2 flex flex-col gap-2.5 pt-1">
              {isWorkerRole && (
                <label
                  htmlFor="new-user-can-assign"
                  className="flex items-center gap-2.5 rounded-xl border border-[var(--ta-border)] bg-[var(--ta-canvas)] px-3.5 py-2.5 text-xs font-medium text-[var(--ta-ink-secondary)] cursor-pointer hover:border-[var(--ta-border-strong)] transition-colors"
                >
                  <input
                    id="new-user-can-assign"
                    type="checkbox"
                    name="can_assign_others"
                    checked={canAssignOthers}
                    onChange={(e) => setCanAssignOthers(e.target.checked)}
                    className="h-4 w-4 rounded border-[var(--ta-border-strong)] accent-[var(--ta-brand)]"
                  />
                  <div>
                    <div className="text-[var(--ta-ink)] font-medium">
                      Can assign tasks to teammates
                    </div>
                    <div className="text-[11px] text-[var(--ta-ink-muted)] font-normal">
                      Allows this employee to assign new tasks to other people instead of self-only
                    </div>
                  </div>
                </label>
              )}

              <label
                htmlFor="new-user-is-admin"
                className="flex items-center gap-2 text-xs font-medium text-[var(--ta-ink-secondary)] cursor-pointer"
              >
                <input
                  id="new-user-is-admin"
                  type="checkbox"
                  name="is_admin"
                  checked={isAdminRole || isAdminChecked}
                  onChange={(e) => setIsAdminChecked(e.target.checked)}
                  disabled={isAdminRole}
                  className="h-4 w-4 rounded border-[var(--ta-border-strong)] accent-[var(--ta-brand)]"
                />
                {isAdminRole
                  ? "Admin access (required for the Admin role)"
                  : "Also give this person Admin access"}
              </label>
            </div>

            {error && (
              <div
                role="alert"
                className="col-span-1 sm:col-span-2 flex items-start gap-2 rounded-xl border border-[var(--ta-blocked-border)] bg-[var(--ta-blocked-wash)] px-3.5 py-2.5 text-xs text-[var(--ta-blocked)]"
              >
                <AlertIcon className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="col-span-1 sm:col-span-2 flex items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-xl bg-[var(--ta-brand)] text-white text-xs sm:text-sm font-medium px-4 py-2 hover:bg-[var(--ta-brand-hover)] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting ? "Adding..." : "Add Team Member"}
              </button>
              <button
                type="button"
                onClick={toggleForm}
                className="rounded-xl border border-[var(--ta-border)] bg-[var(--ta-surface)] text-xs sm:text-sm font-medium text-[var(--ta-ink-secondary)] px-4 py-2 hover:bg-[var(--ta-surface-subtle)] transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
