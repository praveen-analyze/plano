"use client";

import { useRef, useState, useTransition } from "react";
import type { Profile } from "@/lib/types";
import { roleLabel, teamLabel } from "@/lib/labels";
import {
  changeOwnPassword,
  updateOwnAvatar,
  updateOwnProfileInfo,
} from "@/app/actions/profile";
import Avatar from "@/components/Avatar";
import AvatarCropModal from "@/components/AvatarCropModal";
import { AlertIcon, CameraIcon, CheckIcon, EditIcon, TrashIcon } from "@/components/Icons";

async function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.onload = () => resolve(String(reader.result || ""));
    reader.readAsDataURL(file);
  });
}

export default function ProfileView({ me }: { me: Profile }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(me.avatar_url);
  const [cropSource, setCropSource] = useState<string | null>(null);
  const [avatarMessage, setAvatarMessage] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [isAvatarPending, startAvatarTransition] = useTransition();

  const [editingPersonal, setEditingPersonal] = useState(false);
  const [editingWork, setEditingWork] = useState(false);
  const [infoError, setInfoError] = useState<string | null>(null);
  const [infoSuccess, setInfoSuccess] = useState<string | null>(null);
  const [isSavingInfo, startInfoTransition] = useTransition();

  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [isSavingPassword, startPasswordTransition] = useTransition();
  const passwordFormRef = useRef<HTMLFormElement>(null);

  async function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setAvatarError(null);
    setAvatarMessage(null);
    if (!file.type.startsWith("image/")) {
      setAvatarError("Please select an image file (PNG, JPG, or WebP).");
      return;
    }

    try {
      const rawUrl = await readFileAsDataUrl(file);
      setCropSource(rawUrl);
    } catch {
      setAvatarError("Could not read image. Please try another photo.");
    }
  }

  function handleSaveCroppedAvatar(croppedDataUrl: string) {
    setAvatarError(null);
    setAvatarMessage(null);
    startAvatarTransition(async () => {
      const res = await updateOwnAvatar(croppedDataUrl);
      if (res?.error) {
        setAvatarError(res.error);
        setCropSource(null);
      } else {
        setAvatarUrl(res.avatar_url ?? croppedDataUrl);
        setCropSource(null);
        setAvatarMessage("Profile picture updated.");
      }
    });
  }

  function handleRemoveAvatar() {
    setAvatarError(null);
    setAvatarMessage(null);
    startAvatarTransition(async () => {
      const res = await updateOwnAvatar(null);
      if (res?.error) {
        setAvatarError(res.error);
      } else {
        setAvatarUrl(null);
        setAvatarMessage("Profile picture removed.");
      }
    });
  }

  function handleProfileSave(formData: FormData, closeSection: () => void) {
    setInfoError(null);
    setInfoSuccess(null);
    startInfoTransition(async () => {
      const res = await updateOwnProfileInfo(formData);
      if (res?.error) {
        setInfoError(res.error);
      } else {
        closeSection();
        setInfoSuccess("Profile information updated.");
      }
    });
  }

  function handlePasswordSubmit(formData: FormData) {
    setPasswordError(null);
    setPasswordSuccess(false);
    startPasswordTransition(async () => {
      const res = await changeOwnPassword(formData);
      if (res?.error) {
        setPasswordError(res.error);
      } else {
        setPasswordSuccess(true);
        passwordFormRef.current?.reset();
      }
    });
  }

  const nameParts = me.name.trim().split(/\s+/);
  const firstName = nameParts[0] || me.name;
  const lastName = nameParts.slice(1).join(" ") || "-";

  return (
    <div className="profile-workspace space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-[var(--ta-ink)]">Profile</h2>
        {infoSuccess && (
          <div
            role="status"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ta-done-wash)] px-3 py-1 text-xs font-medium text-[var(--ta-done)]"
          >
            <CheckIcon className="h-3.5 w-3.5" />
            <span>{infoSuccess}</span>
          </div>
        )}
      </div>

      {/* Card 1: Profile Photo & Personal Information (TailAdmin /profile style) */}
      <section className="rounded-[20px] border border-[var(--ta-border)] bg-[var(--ta-card-bg,var(--ta-surface))] backdrop-blur-xl shadow-[var(--ta-shadow-sm)] p-5 sm:p-6 space-y-6">
        {/* V22 dark banner — avatar overlaps it below, like the profile frame */}
        <div className="v22-hero profile-banner -mx-5 -mt-5 h-28 sm:-mx-6 sm:-mt-6" aria-hidden="true" />

        {/* Profile Identity Banner with Photo Upload — overlaps the banner above */}
        <div className="profile-overlap flex flex-col justify-between gap-4 border-b border-[var(--ta-border-subtle)] pb-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="avatar-pull relative rounded-full shadow-[var(--ta-shadow-md)] ring-4 ring-[var(--ta-surface)]">
              <Avatar name={me.name} src={avatarUrl} size="xl" />
              <button
                type="button"
                disabled={isAvatarPending}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Upload profile photo"
                title="Upload profile photo"
                className="absolute bottom-0 right-0 inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-[var(--ta-surface)] bg-[var(--ta-brand)] text-white hover:bg-[var(--ta-brand-hover)] transition-colors shadow-xs cursor-pointer disabled:opacity-50"
              >
                <CameraIcon className="h-3.5 w-3.5" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFilePick}
                className="hidden"
              />
            </div>

            <div className="min-w-0 space-y-1">
              <div className="text-lg font-semibold text-[var(--ta-ink)] truncate">{me.name}</div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ta-ink-muted)]">
                <span>{me.job_title || roleLabel(me.role)}</span>
                {me.location && (
                  <>
                    <span aria-hidden="true">|</span>
                    <span>{me.location}</span>
                  </>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-0.5">
                <button
                  type="button"
                  disabled={isAvatarPending}
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-medium text-[var(--ta-brand)] hover:underline cursor-pointer disabled:opacity-50"
                >
                  {isAvatarPending ? "Saving..." : avatarUrl ? "Change photo" : "Upload photo"}
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    disabled={isAvatarPending}
                    onClick={() => setCropSource(avatarUrl)}
                    className="text-xs font-medium text-[var(--ta-ink-secondary)] hover:text-[var(--ta-ink)] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    Adjust crop
                  </button>
                )}
                {avatarUrl && (
                  <button
                    type="button"
                    disabled={isAvatarPending}
                    onClick={handleRemoveAvatar}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ta-ink-muted)] hover:text-[var(--ta-blocked)] cursor-pointer disabled:opacity-50"
                  >
                    <TrashIcon className="h-3 w-3" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full border border-[var(--ta-border)] bg-[var(--ta-canvas)] px-3 py-1 font-mono text-xs text-[var(--ta-ink-secondary)]">
              ID: {me.employee_id}
            </span>
            <span className="rounded-full bg-[var(--ta-brand-wash)] px-3 py-1 text-xs font-medium text-[var(--ta-brand)]">
              {roleLabel(me.role)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-[var(--ta-ink)]">Personal Information</h3>
          <button
            type="button"
            onClick={() => {
              setEditingPersonal((v) => !v);
              setInfoError(null);
              setInfoSuccess(null);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--ta-border)] bg-[var(--ta-surface)] px-4 text-xs font-medium text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)] hover:text-[var(--ta-ink)] transition-colors cursor-pointer"
          >
            <EditIcon className="h-3.5 w-3.5" />
            <span>{editingPersonal ? "Cancel" : "Edit"}</span>
          </button>
        </div>

        {avatarError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-[var(--ta-blocked-border)] bg-[var(--ta-blocked-wash)] px-3.5 py-2.5 text-xs text-[var(--ta-blocked)]"
          >
            <AlertIcon className="h-4 w-4 shrink-0" />
            <span>{avatarError}</span>
          </div>
        )}

        {avatarMessage && !avatarError && (
          <div
            role="status"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ta-done-border)] bg-[var(--ta-done-wash)] px-3.5 py-2 text-xs font-medium text-[var(--ta-done)]"
          >
            <CheckIcon className="h-3.5 w-3.5" />
            <span>{avatarMessage}</span>
          </div>
        )}

        {editingPersonal ? (
          <form
            action={(fd) => handleProfileSave(fd, () => setEditingPersonal(false))}
            className="space-y-4"
          >
            <input type="hidden" name="location" value={me.location} />
            <input type="hidden" name="timezone" value={me.timezone} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="profile-name"
                  name="name"
                  required
                  maxLength={100}
                  defaultValue={me.name}
                  className="ta-input text-base sm:text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-job-title"
                  className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
                >
                  Specialty / Bio role
                </label>
                <input
                  id="profile-job-title"
                  name="job_title"
                  maxLength={80}
                  defaultValue={me.job_title}
                  placeholder="e.g. Team Manager, Technical SEO"
                  className="ta-input text-base sm:text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
                >
                  Email address
                </label>
                <input
                  id="profile-email"
                  name="email"
                  type="email"
                  maxLength={120}
                  defaultValue={me.email}
                  placeholder="name@company.com"
                  className="ta-input text-base sm:text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-phone"
                  className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
                >
                  Phone
                </label>
                <input
                  id="profile-phone"
                  name="phone"
                  type="tel"
                  maxLength={40}
                  defaultValue={me.phone}
                  placeholder="+91 98765 43210"
                  className="ta-input text-base sm:text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="profile-bio"
                  className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
                >
                  About / Bio
                </label>
                <textarea
                  id="profile-bio"
                  name="bio"
                  rows={2}
                  maxLength={300}
                  defaultValue={me.bio}
                  placeholder="Share your responsibilities, focus areas, or working preferences..."
                  className="w-full rounded-lg border border-[var(--ta-border-strong)] bg-[var(--ta-surface)] px-3 py-2 text-base sm:text-sm text-[var(--ta-ink)] placeholder:text-[var(--ta-ink-muted)] focus:outline-none focus:border-[var(--ta-brand)] focus:ring-2 focus:ring-[var(--ta-brand)]/15 resize-y"
                />
              </div>
            </div>

            {infoError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-[var(--ta-blocked-border)] bg-[var(--ta-blocked-wash)] px-3.5 py-2.5 text-xs text-[var(--ta-blocked)]"
              >
                <AlertIcon className="h-4 w-4 shrink-0" />
                <span>{infoError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingPersonal(false)}
                className="rounded-lg border border-[var(--ta-border)] bg-[var(--ta-surface)] px-4 py-2 text-xs font-medium text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingInfo}
                className="rounded-lg bg-[var(--ta-brand)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--ta-brand-hover)] disabled:opacity-60 cursor-pointer"
              >
                {isSavingInfo ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
            <div>
              <div className="text-xs text-[var(--ta-ink-muted)]">First Name</div>
              <div className="mt-1 text-sm font-medium text-[var(--ta-ink)]">{firstName}</div>
            </div>
            <div>
              <div className="text-xs text-[var(--ta-ink-muted)]">Last Name</div>
              <div className="mt-1 text-sm font-medium text-[var(--ta-ink)]">{lastName}</div>
            </div>
            <div>
              <div className="text-xs text-[var(--ta-ink-muted)]">Specialty / Role</div>
              <div className="mt-1 text-sm font-medium text-[var(--ta-ink)]">
                {me.job_title || roleLabel(me.role)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--ta-ink-muted)]">Email address</div>
              <div className="mt-1 text-sm font-medium text-[var(--ta-ink)] break-all">
                {me.email || "Not added yet"}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--ta-ink-muted)]">Phone</div>
              <div className="mt-1 text-sm font-medium text-[var(--ta-ink)]">
                {me.phone || "Not added yet"}
              </div>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <div className="text-xs text-[var(--ta-ink-muted)]">Bio</div>
              <div className="mt-1 text-sm text-[var(--ta-ink-secondary)] leading-relaxed">
                {me.bio || "Add a short bio to let teammates know what you focus on."}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Card 2: Work Details & Location (TailAdmin second card pattern) */}
      <section className="rounded-2xl border border-[var(--ta-border)] bg-[var(--ta-surface)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-[var(--ta-ink)]">Work &amp; Location</h3>
          <button
            type="button"
            onClick={() => {
              setEditingWork((v) => !v);
              setInfoError(null);
              setInfoSuccess(null);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--ta-border)] bg-[var(--ta-surface)] px-4 text-xs font-medium text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)] hover:text-[var(--ta-ink)] transition-colors cursor-pointer"
          >
            <EditIcon className="h-3.5 w-3.5" />
            <span>{editingWork ? "Cancel" : "Edit"}</span>
          </button>
        </div>

        {editingWork ? (
          <form
            action={(fd) => handleProfileSave(fd, () => setEditingWork(false))}
            className="space-y-4"
          >
            <input type="hidden" name="name" value={me.name} />
            <input type="hidden" name="job_title" value={me.job_title} />
            <input type="hidden" name="email" value={me.email} />
            <input type="hidden" name="phone" value={me.phone} />
            <input type="hidden" name="bio" value={me.bio} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-location"
                  className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
                >
                  City / Location
                </label>
                <input
                  id="profile-location"
                  name="location"
                  maxLength={100}
                  defaultValue={me.location}
                  placeholder="e.g. Bengaluru, India"
                  className="ta-input text-base sm:text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-timezone"
                  className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
                >
                  Timezone
                </label>
                <input
                  id="profile-timezone"
                  name="timezone"
                  maxLength={60}
                  defaultValue={me.timezone}
                  placeholder="e.g. Asia/Kolkata (IST)"
                  className="ta-input text-base sm:text-sm"
                />
              </div>
            </div>

            {infoError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-[var(--ta-blocked-border)] bg-[var(--ta-blocked-wash)] px-3.5 py-2.5 text-xs text-[var(--ta-blocked)]"
              >
                <AlertIcon className="h-4 w-4 shrink-0" />
                <span>{infoError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingWork(false)}
                className="rounded-lg border border-[var(--ta-border)] bg-[var(--ta-surface)] px-4 py-2 text-xs font-medium text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingInfo}
                className="rounded-lg bg-[var(--ta-brand)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--ta-brand-hover)] disabled:opacity-60 cursor-pointer"
              >
                {isSavingInfo ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-5">
            <div>
              <div className="text-xs text-[var(--ta-ink-muted)]">Team</div>
              <div className="mt-1 text-sm font-medium text-[var(--ta-ink)]">
                {teamLabel(me.team)} team
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--ta-ink-muted)]">Location</div>
              <div className="mt-1 text-sm font-medium text-[var(--ta-ink)]">
                {me.location || "Not set"}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--ta-ink-muted)]">Timezone</div>
              <div className="mt-1 text-sm font-medium text-[var(--ta-ink)]">
                {me.timezone || "Asia/Kolkata (IST)"}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--ta-ink-muted)]">Task Delegation</div>
              <div className="mt-1 text-sm font-medium text-[var(--ta-ink)]">
                {me.can_assign_others || me.role !== "worker"
                  ? "Can assign to teammates"
                  : "Self-assigned only"}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Card 3: Security (Password Update) */}
      <section className="rounded-2xl border border-[var(--ta-border)] bg-[var(--ta-surface)] p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-[var(--ta-ink)]">Security</h3>
          <p className="text-xs text-[var(--ta-ink-muted)] mt-0.5">
            Update your workspace sign-in password.
          </p>
        </div>

        <form ref={passwordFormRef} action={handlePasswordSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="current-password"
                className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
              >
                Current password
              </label>
              <input
                id="current-password"
                name="current_password"
                type="password"
                required
                autoComplete="current-password"
                className="ta-input text-base sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
              >
                New password
              </label>
              <input
                id="new-password"
                name="new_password"
                type="password"
                required
                minLength={4}
                autoComplete="new-password"
                className="ta-input text-base sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5"
              >
                Confirm new password
              </label>
              <input
                id="confirm-password"
                name="confirm_password"
                type="password"
                required
                minLength={4}
                autoComplete="new-password"
                className="ta-input text-base sm:text-sm"
              />
            </div>
          </div>

          {passwordError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-[var(--ta-blocked-border)] bg-[var(--ta-blocked-wash)] px-3.5 py-2.5 text-xs text-[var(--ta-blocked)]"
            >
              <AlertIcon className="h-4 w-4 shrink-0" />
              <span>{passwordError}</span>
            </div>
          )}

          {passwordSuccess && (
            <div
              role="status"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ta-done-border)] bg-[var(--ta-done-wash)] px-3.5 py-2 text-xs font-medium text-[var(--ta-done)]"
            >
              <CheckIcon className="h-3.5 w-3.5" />
              <span>Password updated successfully.</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSavingPassword}
              className="rounded-lg bg-[var(--ta-brand)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--ta-brand-hover)] disabled:opacity-60 cursor-pointer"
            >
              {isSavingPassword ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </section>

      <AvatarCropModal
        src={cropSource}
        isSaving={isAvatarPending}
        onCancel={() => setCropSource(null)}
        onSave={handleSaveCroppedAvatar}
      />
    </div>
  );
}

