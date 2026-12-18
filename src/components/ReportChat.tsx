"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import gsap from "gsap";
import {
  askReport,
  getSeoTeamOverview,
  type SeoMemberOverview,
} from "@/app/actions/reports";
import { askAssistantInsights, type InsightsPreset } from "@/app/actions/ai-insights";
import { roleLabel } from "@/lib/labels";
import Avatar from "@/components/Avatar";
import { CloseIcon } from "@/components/Icons";
import { StatusGlyph } from "@/components/StatusGlyph";
import MagneticButton from "@/components/motion/MagneticButton";
import { prefersReducedMotion } from "@/lib/motion/prefersReducedMotion";

function day(offset = 0) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(Date.now() + offset * 86400000));
}

type Message = { role: "user" | "assistant"; content: string };
type ContentBlock = { heading: string; bullets: string[] } | { text: string };

function parseReportContent(content: string): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  let current: { heading: string; bullets: string[] } | null = null;
  for (const rawLine of content.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    const heading = line.match(/^#{1,3}\s*(.+)$/);
    if (heading) {
      current = { heading: heading[1].trim(), bullets: [] };
      blocks.push(current);
      continue;
    }
    const bullet = line.match(/^[-*]\s+(.+)$/);
    if (bullet && current) {
      current.bullets.push(bullet[1].trim());
      continue;
    }
    current = null;
    blocks.push({ text: line });
  }
  return blocks;
}

export default function ReportChat() {
  const [open, setOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => day());
  const [overview, setOverview] = useState<{ date: string; members: SeoMemberOverview[] } | null>(
    null
  );
  const [overviewError, setOverviewError] = useState("");
  const [isLoadingOverview, startOverviewTransition] = useTransition();

  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [chatError, setChatError] = useState("");
  const [pendingQuestion, setPendingQuestion] = useState("");
  const [isChatPending, startChatTransition] = useTransition();

  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "instant" });
  }, [messages, isChatPending, overview, open]);

  useEffect(() => {
    if (!open || !panelRef.current) return;
    panelRef.current.focus();
    if (!prefersReducedMotion()) {
      gsap.fromTo(
        panelRef.current,
        { opacity: 0, y: 18, scale: 0.9, transformOrigin: "bottom right" },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.34,
          ease: "back.out(1.4)",
          clearProps: "transform,opacity",
        }
      );
    }
  }, [open]);

  function playLauncherMotion() {
    if (prefersReducedMotion()) return;
    if (launcherRef.current) {
      gsap
        .timeline()
        .to(launcherRef.current, { scale: 0.86, duration: 0.1, ease: "power2.in" })
        .to(launcherRef.current, { scale: 1.08, duration: 0.2, ease: "back.out(2.2)" })
        .to(launcherRef.current, { scale: 1, duration: 0.16, ease: "power2.out" });
    }
  }

  function toggleOpen() {
    playLauncherMotion();
    if (open) {
      setOpen(false);
    } else {
      setOpen(true);
    }
  }

  function close() {
    setOpen(false);
    launcherRef.current?.focus();
  }

  function handleLoadOverview() {
    if (isLoadingOverview) return;
    const date = selectedDate || day();
    setOverviewError("");
    startOverviewTransition(async () => {
      try {
        const res = await getSeoTeamOverview(date);
        if (res.error) {
          setOverviewError(res.error);
          return;
        }
        setOverview({ date: res.date ?? date, members: res.members ?? [] });
      } catch {
        setOverviewError("Could not load SEO Team Report. Please try again.");
      }
    });
  }

  function handleSendChat() {
    const text = question.trim();
    if (isChatPending || !text || messages.length >= 20) return;
    const date = selectedDate || day();
    const next: Message[] = [...messages, { role: "user", content: text }];
    setChatError("");
    setPendingQuestion(text);
    startChatTransition(async () => {
      try {
        const result = await askReport(date, next);
        if (result.error) {
          setChatError(result.error);
          return;
        }
        if (result.answer) {
          setMessages([...next, { role: "assistant", content: result.answer }]);
          setQuestion("");
        }
      } catch {
        setChatError("Could not reach Plano AI. Please try again.");
      } finally {
        setPendingQuestion("");
      }
    });
  }

  function handleQuickAsk(label: string, preset: InsightsPreset) {
    if (isChatPending || messages.length >= 20) return;
    const next: Message[] = [...messages, { role: "user", content: label }];
    setChatError("");
    setPendingQuestion(label);
    startChatTransition(async () => {
      try {
        const result = await askAssistantInsights(label, preset);
        if ("error" in result && result.error) {
          setChatError(result.error);
          return;
        }
        if ("answer" in result && result.answer) {
          setMessages([...next, { role: "assistant", content: result.answer }]);
        }
      } catch {
        setChatError("Could not reach Plano AI. Please try again.");
      } finally {
        setPendingQuestion("");
      }
    });
  }

  return (
    <div className="plano-ai">
      {open && (
        <section
          ref={panelRef}
          tabIndex={-1}
          id="plano-ai-chat"
          role="dialog"
          aria-modal="false"
          aria-labelledby="plano-ai-title"
          className="plano-ai-panel"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              close();
            }
          }}
        >
          <header className="plano-ai-header">
            <span className="h-9 w-9 shrink-0 flex items-center justify-center">
              <Image
                src="/plano-ai-character.png"
                alt="Plano AI"
                width={36}
                height={36}
                className="h-full w-full object-contain"
              />
            </span>
            <div>
              <h2 id="plano-ai-title">Plano AI</h2>
              <p>SEO Team Report &amp; chat</p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close Plano AI"
              className="plano-ai-close"
            >
              <CloseIcon />
            </button>
          </header>

          {/* Simple SEO Team Report button + Date selector right beside it */}
          <div className="plano-ai-controls">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isLoadingOverview}
                onClick={handleLoadOverview}
                className="ui-button ui-button-primary flex-1 whitespace-nowrap"
              >
                {isLoadingOverview ? "Loading..." : "SEO Team Report"}
              </button>
              <input
                type="date"
                aria-label="Report date"
                value={selectedDate}
                max={day()}
                disabled={isLoadingOverview || isChatPending}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setOverview(null);
                  setOverviewError("");
                }}
                className="ta-input h-9 w-[142px] shrink-0 font-mono text-xs"
              />
            </div>
            {overviewError && (
              <p role="alert" className="text-xs text-[var(--ta-blocked)]">
                {overviewError}
              </p>
            )}
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick AI insights">
              {(
                [
                  ["Today's summary", "today"],
                  ["What should I do first?", "week"],
                  ["Workload analysis", "week"],
                  ["Blockers & risks", "week"],
                  ["Weekly report", "week"],
                ] as [string, InsightsPreset][]
              ).map(([label, preset]) => (
                <button
                  key={label}
                  type="button"
                  disabled={isChatPending || messages.length >= 20}
                  onClick={() => handleQuickAsk(label, preset)}
                  className="rounded-full bg-[var(--ta-surface-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--ta-ink-secondary)] transition-colors hover:bg-[var(--ta-brand-wash)] hover:text-[var(--ta-brand)] disabled:opacity-50 cursor-pointer"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div
            ref={logRef}
            className="plano-ai-log space-y-4"
            role="log"
            aria-label="Plano AI overview and chat"
            aria-live="polite"
            aria-busy={isChatPending || isLoadingOverview}
          >
            {/* Overview Block (Workers & TLs) */}
            {overview && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--ta-ink)]">
                    SEO Team Report · {overview.date}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOverview(null)}
                    className="text-[11px] font-medium text-[var(--ta-ink-muted)] hover:text-[var(--ta-ink)] cursor-pointer"
                  >
                    Hide
                  </button>
                </div>

                {overview.members.length === 0 ? (
                  <p className="text-xs text-[var(--ta-ink-muted)] py-2">
                    No Team Leads or Employees found.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {overview.members.map((member) => {
                      const totalCount =
                        member.done.length + member.inProgress.length + member.todo.length;
                      return (
                        <div key={member.id} className="plano-ai-card space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <Avatar name={member.name} src={member.avatar_url} size="xs" />
                              <span className="text-xs font-semibold text-[var(--ta-ink)] truncate">
                                {member.name}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-medium shrink-0 ${
                                  member.role === "tl"
                                    ? "bg-[var(--ta-brand-wash)] text-[var(--ta-brand)]"
                                    : "bg-[var(--ta-surface)] text-[var(--ta-ink-muted)]"
                                }`}
                              >
                                {member.job_title || roleLabel(member.role)}
                              </span>
                            </div>
                            <span className="text-[11px] font-mono tabular-nums text-[var(--ta-ink-muted)] shrink-0">
                              {member.done.length}/{totalCount} done
                            </span>
                          </div>

                          {totalCount === 0 ? (
                            <p className="text-[11px] text-[var(--ta-ink-muted)]">
                              No tasks recorded by {overview.date}.
                            </p>
                          ) : (
                            <div className="space-y-1">
                              {member.done.map((t) => (
                                <div key={t.id} className="flex items-start gap-1.5 text-xs">
                                  <StatusGlyph status="done" className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                                  <div className="min-w-0">
                                    <span className="text-[var(--ta-ink)] font-medium">
                                      {t.title}
                                    </span>
                                    <span className="text-[11px] text-[var(--ta-done)] ml-1.5">
                                      {t.completedOnDate ? "Done on date" : "Done"}
                                    </span>
                                  </div>
                                </div>
                              ))}
                              {member.inProgress.map((t) => (
                                <div key={t.id} className="flex items-start gap-1.5 text-xs">
                                  <StatusGlyph
                                    status="in_progress"
                                    className="h-3.5 w-3.5 shrink-0 mt-0.5"
                                  />
                                  <div className="min-w-0">
                                    <span className="text-[var(--ta-ink-secondary)]">{t.title}</span>
                                    <span className="text-[11px] text-[var(--ta-progress)] ml-1.5">
                                      In progress{t.overdue ? " · overdue" : ""}
                                    </span>
                                  </div>
                                </div>
                              ))}
                              {member.todo.map((t) => (
                                <div key={t.id} className="flex items-start gap-1.5 text-xs">
                                  <StatusGlyph status="todo" className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                                  <div className="min-w-0">
                                    <span className="text-[var(--ta-ink-muted)]">{t.title}</span>
                                    <span className="text-[11px] text-[var(--ta-ink-muted)] ml-1.5">
                                      To do{t.overdue ? " · overdue" : ""}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Empty Welcome Hint */}
            {!overview && !messages.length && !isChatPending && (
              <div className="plano-ai-welcome">
                <h3>Team overview &amp; quick chat</h3>
                <p>
                  Click <strong>SEO Team Report</strong> above to see what Employees and Team Leads
                  completed for the chosen date, or ask a question below.
                </p>
              </div>
            )}

            {/* Regular Chat Messages */}
            {messages.map((m, i) => (
              <div key={i} className={"plano-ai-message plano-ai-message-" + m.role}>
                <span>{m.role === "user" ? "You" : "Plano AI"}</span>
                {m.role === "assistant" ? (
                  <div className="plano-ai-boxes">
                    {parseReportContent(m.content).map((block, j) =>
                      "heading" in block ? (
                        <div key={j} className="plano-ai-card">
                          <h4>{block.heading}</h4>
                          <ul>
                            {block.bullets.map((b, k) => (
                              <li key={k}>{b}</li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <p key={j} className="plano-ai-note">
                          {block.text}
                        </p>
                      )
                    )}
                  </div>
                ) : (
                  <p>{m.content}</p>
                )}
              </div>
            ))}

            {isChatPending && (
              <div className="plano-ai-message">
                <span>You</span>
                <p>{pendingQuestion}</p>
                <div className="report-loading" role="status">
                  Plano AI is replying…
                  <div className="report-skeleton" />
                  <div className="report-skeleton" />
                </div>
              </div>
            )}
          </div>

          <footer className="plano-ai-footer">
            {chatError && (
              <p role="alert" className="report-error">
                {chatError}
              </p>
            )}
            {messages.length >= 20 && (
              <p className="plano-ai-caption">Clear chat to start a fresh conversation.</p>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendChat();
              }}
              className="plano-ai-composer"
            >
              <label className="sr-only" htmlFor="plano-ai-question">
                Ask Plano AI
              </label>
              <input
                ref={inputRef}
                id="plano-ai-question"
                className="ta-input"
                maxLength={2000}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about a teammate or task..."
                disabled={isChatPending || messages.length >= 20}
              />
              <button
                type="submit"
                className="ui-button ui-button-primary"
                disabled={isChatPending || !question.trim() || messages.length >= 20}
              >
                Send
              </button>
            </form>
          </footer>
        </section>
      )}

      <MagneticButton strength={12}>
        <div className="relative flex justify-end">
          <button
            ref={launcherRef}
            className="plano-ai-launcher"
            type="button"
            aria-expanded={open}
            aria-controls="plano-ai-chat"
            aria-label={open ? "Close Plano AI" : "Open Plano AI"}
            title="Plano AI"
            onClick={toggleOpen}
          >
            <Image
              unoptimized
              src="/plano-ai-character.png"
              alt="Plano AI"
              width={48}
              height={48}
              className="h-full w-full object-contain"
            />
          </button>
        </div>
      </MagneticButton>
    </div>
  );
}
