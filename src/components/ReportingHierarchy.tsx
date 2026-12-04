"use client";

import { useState } from "react";
import type { Profile } from "@/lib/types";
import { roleLabel } from "@/lib/labels";
import Avatar from "@/components/Avatar";
import { ChevronDownIcon, HierarchyIcon, ShieldIcon } from "@/components/Icons";
import StaggerIn from "@/components/motion/StaggerIn";

function MemberNode({
  person,
  tier,
}: {
  person: Profile;
  tier: "owner" | "tl" | "worker";
}) {
  const tierStyles =
    tier === "owner"
      ? "border-[var(--ta-brand-border)] bg-[var(--ta-node-owner-bg)]"
      : tier === "tl"
        ? "border-[var(--ta-brand-border)] bg-[var(--ta-node-tl-bg)]"
        : "border-[var(--ta-border)] bg-[var(--ta-surface)]";

  const roleBadgeStyles =
    tier === "owner"
      ? "bg-[var(--ta-ink)] text-[var(--ta-surface)]"
      : tier === "tl"
        ? "bg-[var(--ta-brand)] text-white"
        : "bg-[var(--ta-surface-subtle)] text-[var(--ta-ink-secondary)]";

  return (
    <div
      className={`ta-card-interactive rounded-xl border px-4 py-3.5 flex items-start gap-3 min-w-[220px] ${tierStyles}`}
    >
      <Avatar name={person.name} src={person.avatar_url} size="md" />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-[var(--ta-ink)] truncate">
            {person.name}
          </span>
          {person.is_admin && (
            <span
              title="Admin access"
              className="inline-flex items-center gap-0.5 rounded-full bg-[var(--ta-brand-wash)] px-2 py-0.5 text-[11px] font-medium text-[var(--ta-brand)] shrink-0"
            >
              <ShieldIcon className="h-3 w-3" />
              <span>Admin</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${roleBadgeStyles}`}>
            {person.job_title || roleLabel(person.role)}
          </span>
          <span className="font-mono text-[11px] text-[var(--ta-ink-muted)]">
            {person.employee_id}
          </span>
        </div>

        {person.job_title && (
          <div className="text-[11px] text-[var(--ta-ink-muted)]">
            Access: {roleLabel(person.role)}
          </div>
        )}
      </div>
    </div>
  );
}

function TierConnector() {
  return (
    <div aria-hidden="true" className="flex flex-col items-center py-1">
      <div className="w-px h-5 bg-[var(--ta-border-strong)]" />
      <div className="h-2.5 w-2.5 rounded-full border-2 border-[var(--ta-brand)] bg-[var(--ta-surface)]" />
      <div className="w-px h-5 bg-[var(--ta-border-strong)]" />
    </div>
  );
}

export default function ReportingHierarchy({
  ownerManagers,
  teamLeads,
  workers,
  admins,
  totalMembers,
}: {
  ownerManagers: Profile[];
  teamLeads: Profile[];
  workers: Profile[];
  admins: Profile[];
  totalMembers: number;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section aria-labelledby="hierarchy-heading" className="space-y-3">
      <div className="ta-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--ta-brand-wash)] text-[var(--ta-brand)]">
            <HierarchyIcon className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 id="hierarchy-heading" className="text-sm sm:text-base font-semibold text-[var(--ta-ink)]">
                Reporting Hierarchy
              </h2>
              <span className="rounded-full bg-[var(--ta-surface-subtle)] px-2.5 py-0.5 text-xs font-medium tabular-nums text-[var(--ta-ink-secondary)]">
                {totalMembers} {totalMembers === 1 ? "member" : "members"}
              </span>
            </div>
            <p className="text-xs text-[var(--ta-ink-muted)] mt-0.5">
              View reporting tiers across Owner / Manager, Team Leads, and Specialists
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          aria-expanded={isOpen}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
            isOpen
              ? "border border-[var(--ta-border-strong)] bg-[var(--ta-surface-subtle)] text-[var(--ta-ink)]"
              : "bg-[var(--ta-brand)] text-white hover:bg-[var(--ta-brand-hover)]"
          }`}
        >
          <span>{isOpen ? "Hide Hierarchy" : "View Reporting Hierarchy"}</span>
          <ChevronDownIcon
            className={`h-4 w-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      {isOpen && (
        <div className="ta-card p-6 sm:p-7">
          <div className="flex flex-col items-center">
            <div className="w-full flex flex-col items-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-[var(--ta-surface-subtle)] px-3.5 py-1 text-xs font-medium text-[var(--ta-ink-secondary)] mb-3">
                <span>Owner / Manager</span>
                <span className="font-mono tabular-nums text-[var(--ta-ink-muted)]">
                  {ownerManagers.length}
                </span>
              </div>
              {ownerManagers.length === 0 ? (
                <p className="text-xs text-[var(--ta-ink-muted)] py-2">
                  No Owner / Manager assigned yet
                </p>
              ) : (
                <StaggerIn className="flex flex-wrap justify-center gap-3 w-full">
                  {ownerManagers.map((p) => (
                    <MemberNode key={p.id} person={p} tier="owner" />
                  ))}
                </StaggerIn>
              )}
            </div>

            <TierConnector />

            <div className="w-full flex flex-col items-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-[var(--ta-brand-wash)] px-3.5 py-1 text-xs font-medium text-[var(--ta-brand)] mb-3">
                <span>Team Lead</span>
                <span className="font-mono tabular-nums">{teamLeads.length}</span>
              </div>
              {teamLeads.length === 0 ? (
                <p className="text-xs text-[var(--ta-ink-muted)] py-2">
                  No Team Lead assigned yet
                </p>
              ) : (
                <StaggerIn className="flex flex-wrap justify-center gap-3 w-full">
                  {teamLeads.map((p) => (
                    <MemberNode key={p.id} person={p} tier="tl" />
                  ))}
                </StaggerIn>
              )}
            </div>

            <TierConnector />

            <div className="w-full flex flex-col items-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-[var(--ta-surface-subtle)] px-3.5 py-1 text-xs font-medium text-[var(--ta-ink-secondary)] mb-3">
                <span>Team Specialists &amp; Workers</span>
                <span className="font-mono tabular-nums text-[var(--ta-ink-muted)]">
                  {workers.length}
                </span>
              </div>
              {workers.length === 0 ? (
                <p className="text-xs text-[var(--ta-ink-muted)] py-2">No workers added yet</p>
              ) : (
                <StaggerIn className="w-full max-w-4xl border-t border-[var(--ta-border)] pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {workers.map((p) => (
                    <MemberNode key={p.id} person={p} tier="worker" />
                  ))}
                </StaggerIn>
              )}
            </div>

            {admins.length > 0 && (
              <div className="w-full mt-6 pt-5 border-t border-[var(--ta-border-subtle)] flex flex-col items-center">
                <div className="text-xs font-medium text-[var(--ta-ink-muted)] mb-2.5">
                  Dedicated Admin Accounts ({admins.length})
                </div>
                <div className="flex flex-wrap justify-center gap-3">
                  {admins.map((p) => (
                    <MemberNode key={p.id} person={p} tier="owner" />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
