"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import {
  createGroup,
  deleteGroup,
  deleteMessage,
  editMessage,
  getConversations,
  getMessages,
  markConversationRead,
  sendMessage,
  startDirectMessage,
  updateGroupMembers,
} from "@/app/actions/chat";
import type { ChatConversation, ChatMessage, Profile } from "@/lib/types";
import { splitMentionSegments } from "@/lib/mentions";
import Avatar from "@/components/Avatar";
import {
  CloseIcon,
  EditIcon,
  MoreVerticalIcon,
  PlusIcon,
  SearchIcon,
  SendIcon,
  TrashIcon,
  UsersNavIcon,
} from "@/components/Icons";

const CONVERSATIONS_POLL_MS = 20000;
const MESSAGES_POLL_MS = 4000;
const MAX_MESSAGE_LENGTH = 2000;
const EDIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_MENTION_SUGGESTIONS = 6;

function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

function UnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="ml-auto inline-flex min-w-[1.3rem] h-[1.3rem] items-center justify-center rounded-full bg-[var(--ta-brand)] px-1.5 text-[10px] font-bold tabular-nums text-white shrink-0">
      {count > 99 ? "99+" : count}
    </span>
  );
}

// Finds the "@partial" token touching the caret, if any, so the composer can
// offer live suggestions the way WhatsApp does while typing a tag.
function detectMentionToken(value: string, caret: number): { start: number; query: string } | null {
  const upto = value.slice(0, caret);
  const at = upto.lastIndexOf("@");
  if (at === -1) return null;
  const before = upto[at - 1];
  if (at > 0 && before !== undefined && !/\s/.test(before)) return null;
  const query = upto.slice(at + 1);
  if (/\s/.test(query)) return null;
  return { start: at, query };
}

function GroupMembersModal({
  mode,
  teammates,
  initialMemberIds,
  onClose,
  onCreated,
  onUpdated,
  conversationId,
}: {
  mode: "create" | "edit" | "view";
  // "create"/"edit": every other teammate, to pick from. "view": the group's actual current members.
  teammates: Profile[];
  initialMemberIds: string[];
  onClose: () => void;
  onCreated?: (id: string) => void;
  onUpdated?: () => void;
  conversationId?: string;
}) {
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set(initialMemberIds));
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleSubmit() {
    if (pending) return;
    setError("");
    startTransition(async () => {
      if (mode === "create") {
        const formData = new FormData();
        formData.set("name", name);
        selected.forEach((id) => formData.append("member_ids", id));
        const result = await createGroup(formData);
        if (result.error) {
          setError(result.error);
          return;
        }
        if (result.id) onCreated?.(result.id);
      } else if (mode === "edit" && conversationId) {
        const result = await updateGroupMembers(conversationId, [...selected]);
        if (result.error) {
          setError(result.error);
          return;
        }
        onUpdated?.();
      }
    });
  }

  const title = mode === "create" ? "New Group" : mode === "edit" ? "Manage Members" : "Group Members";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="group-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0a2e25]/50 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ta-card w-full max-w-md p-5 sm:p-6 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--ta-border-subtle)]">
          <h3 id="group-modal-title" className="text-base font-semibold text-[var(--ta-ink)]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ta-ink-muted)] hover:bg-[var(--ta-surface-subtle)] hover:text-[var(--ta-ink)] transition-colors cursor-pointer"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {mode === "create" && (
          <div>
            <label htmlFor="group-name" className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5">
              Group name
            </label>
            <input
              id="group-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              placeholder="e.g. SEO Content Squad"
              className="ta-input text-sm"
            />
          </div>
        )}

        <div>
          {mode !== "view" && (
            <span className="block text-xs font-medium text-[var(--ta-ink-secondary)] mb-1.5">
              Members (existing teammates only)
            </span>
          )}
          <div className="max-h-56 overflow-y-auto rounded-xl border border-[var(--ta-border)] divide-y divide-[var(--ta-border-subtle)]">
            {teammates.map((t) =>
              mode === "view" ? (
                <div key={t.id} className="flex items-center gap-2.5 px-3 py-2 text-sm text-[var(--ta-ink)]">
                  <Avatar name={t.name} src={t.avatar_url} size="xs" />
                  <span className="min-w-0 flex-1 truncate">{t.name}</span>
                </div>
              ) : (
                <label
                  key={t.id}
                  className="flex items-center gap-2.5 px-3 py-2 text-sm text-[var(--ta-ink)] hover:bg-[var(--ta-surface-subtle)] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selected.has(t.id)}
                    onChange={() => toggle(t.id)}
                    className="h-4 w-4 accent-[var(--ta-brand)]"
                  />
                  <Avatar name={t.name} src={t.avatar_url} size="xs" />
                  <span className="min-w-0 flex-1 truncate">{t.name}</span>
                </label>
              )
            )}
            {teammates.length === 0 && (
              <p className="px-3 py-4 text-center text-xs text-[var(--ta-ink-muted)]">Nobody here yet.</p>
            )}
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs text-[var(--ta-blocked)]">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="ui-button border border-[var(--ta-border)]">
            {mode === "view" ? "Close" : "Cancel"}
          </button>
          {mode !== "view" && (
            <button
              type="button"
              disabled={pending || (mode === "create" && !name.trim())}
              onClick={handleSubmit}
              className="ui-button ui-button-primary"
            >
              {pending ? "Saving..." : mode === "create" ? "Create Group" : "Save Members"}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

function NewDirectMessageModal({
  teammates,
  onClose,
  onStarted,
}: {
  teammates: Profile[];
  onClose: () => void;
  onStarted: (id: string) => void;
}) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [, startTransition] = useTransition();

  function handlePick(id: string) {
    if (pendingId) return;
    setPendingId(id);
    setError("");
    startTransition(async () => {
      const result = await startDirectMessage(id);
      if (result.error) {
        setError(result.error);
        setPendingId(null);
        return;
      }
      if (result.id) onStarted(result.id);
    });
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dm-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0a2e25]/50 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ta-card w-full max-w-md p-5 sm:p-6 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--ta-border-subtle)]">
          <h3 id="dm-modal-title" className="text-base font-semibold text-[var(--ta-ink)]">
            New Direct Message
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ta-ink-muted)] hover:bg-[var(--ta-surface-subtle)] hover:text-[var(--ta-ink)] transition-colors cursor-pointer"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-64 overflow-y-auto rounded-xl border border-[var(--ta-border)] divide-y divide-[var(--ta-border-subtle)]">
          {teammates.map((t) => (
            <button
              key={t.id}
              type="button"
              disabled={pendingId !== null}
              onClick={() => handlePick(t.id)}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left text-sm text-[var(--ta-ink)] hover:bg-[var(--ta-surface-subtle)] disabled:opacity-60 cursor-pointer"
            >
              <Avatar name={t.name} src={t.avatar_url} size="xs" />
              <span className="min-w-0 flex-1 truncate">{t.name}</span>
              {pendingId === t.id && <span className="ml-auto text-xs text-[var(--ta-ink-muted)]">Opening...</span>}
            </button>
          ))}
          {teammates.length === 0 && (
            <p className="px-3 py-4 text-center text-xs text-[var(--ta-ink-muted)]">No other teammates yet.</p>
          )}
        </div>

        {error && (
          <p role="alert" className="text-xs text-[var(--ta-blocked)]">
            {error}
          </p>
        )}
      </div>
    </div>,
    document.body
  );
}

// A WhatsApp-style "⋮" overflow menu: closed by default, so Members/Delete
// aren't permanently sitting in the header — tap to reveal them.
function GroupOverflowMenu({
  canManageMembers,
  canDelete,
  onViewMembers,
  onDelete,
}: {
  canManageMembers: boolean;
  canDelete: boolean;
  onViewMembers: () => void;
  onDelete: () => void;
}) {
  // A plain button + conditional render, not <details>/<summary> — some mobile
  // browsers (notably WebKit) don't reliably apply flex layout to a styled
  // <summary>, which can render it with no visible icon.
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label="Group options"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--ta-ink-muted)] hover:text-[var(--ta-ink)] cursor-pointer ${
          open ? "bg-[var(--ta-surface-subtle)]" : ""
        }`}
      >
        <MoreVerticalIcon className="h-4 w-4" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1.5 w-48 rounded-xl border border-[var(--ta-border)] bg-[var(--ta-surface)] p-1.5 shadow-[0_12px_32px_-8px_rgba(16,24,40,0.2)] z-10">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onViewMembers();
            }}
            className="w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--ta-ink)] hover:bg-[var(--ta-surface-subtle)] cursor-pointer"
          >
            {canManageMembers ? "Manage members" : "View members"}
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onDelete();
              }}
              className="w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--ta-blocked)] hover:bg-[var(--ta-surface-subtle)] cursor-pointer"
            >
              Delete group
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function TeamChat({
  me,
  teammates,
  initialConversations,
}: {
  me: Profile;
  teammates: Profile[];
  initialConversations: ChatConversation[];
}) {
  const [conversations, setConversations] = useState(initialConversations);
  const [teamUnread, setTeamUnread] = useState(0);
  const [selectedId, setSelectedId] = useState<string>("team");
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messagesError, setMessagesError] = useState("");
  const [messageSearch, setMessageSearch] = useState("");
  const [text, setText] = useState("");
  const [sendError, setSendError] = useState("");
  const [isSending, startSendTransition] = useTransition();
  const [, startMessagesRefresh] = useTransition();
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [viewingGroupId, setViewingGroupId] = useState<string | null>(null);
  const [showDMModal, setShowDMModal] = useState(false);
  const [mentionToken, setMentionToken] = useState<{ start: number; query: string } | null>(null);

  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [editError, setEditError] = useState("");
  const [, startEditTransition] = useTransition();
  const [, startDeleteTransition] = useTransition();
  const [, startGroupDeleteTransition] = useTransition();
  const [groupActionError, setGroupActionError] = useState("");
  const [now, setNow] = useState<number | null>(null);

  const logRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLInputElement>(null);
  const lastReadSignatureRef = useRef<{ id: string; lastMessageId: string | null }>({
    id: "",
    lastMessageId: null,
  });

  const nameById = useMemo(() => new Map(teammates.map((t) => [t.id, t])), [teammates]);
  const mentionTargets = useMemo(() => teammates.map((t) => ({ id: t.id, name: t.name })), [teammates]);
  const otherTeammates = useMemo(() => teammates.filter((t) => t.id !== me.id), [teammates, me.id]);

  const groups = useMemo(() => conversations.filter((c) => c.kind === "group"), [conversations]);
  const dms = useMemo(() => conversations.filter((c) => c.kind === "dm"), [conversations]);
  const selectedConversation = conversations.find((c) => c.id === selectedId) ?? null;

  const mentionMatches = useMemo(() => {
    if (!mentionToken) return [];
    const q = mentionToken.query.toLowerCase();
    return teammates.filter((t) => t.name.toLowerCase().includes(q)).slice(0, MAX_MENTION_SUGGESTIONS);
  }, [mentionToken, teammates]);

  function dmPartnerName(conversation: ChatConversation): string {
    const otherId = conversation.member_ids.find((id) => id !== me.id);
    return (otherId && nameById.get(otherId)?.name) || "Unknown teammate";
  }

  async function refreshConversations() {
    const result = await getConversations();
    if (result.conversations) setConversations(result.conversations);
    if (typeof result.teamUnreadCount === "number") setTeamUnread(result.teamUnreadCount);
  }

  async function refreshMessages(conversationId: string) {
    const result = await getMessages(conversationId);
    if (result.error) {
      setMessagesError(result.error);
      return;
    }
    setMessagesError("");
    const msgs = result.messages ?? [];
    setMessages(msgs);

    // Only write a "read" mark when something actually changed for this
    // conversation (first load, or a new last message) — not on every
    // unchanged poll tick, to keep idle viewing cheap on the server.
    const lastMessageId = msgs.length ? msgs[msgs.length - 1].id : null;
    const sig = lastReadSignatureRef.current;
    if (sig.id !== conversationId || sig.lastMessageId !== lastMessageId) {
      lastReadSignatureRef.current = { id: conversationId, lastMessageId };
      markConversationRead(conversationId);
    }
  }

  useEffect(() => {
    startMessagesRefresh(() => {
      refreshMessages(selectedId);
    });
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") refreshMessages(selectedId);
    }, MESSAGES_POLL_MS);
    return () => clearInterval(timer);
  }, [selectedId, startMessagesRefresh]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") refreshConversations();
    }, CONVERSATIONS_POLL_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "instant" });
  }, [messages]);

  // Drives the 15-minute edit-window check below without calling Date.now() during render.
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = setInterval(update, 10000);
    return () => clearInterval(timer);
  }, []);

  function selectConversation(id: string) {
    setSelectedId(id);
    setMobileShowChat(true);
    setSendError("");
    setEditingMessageId(null);
    setMentionToken(null);
    if (id === "team") setTeamUnread(0);
    else setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, unread_count: 0 } : c)));
    // The nav badge in AppShell is a separate server component; it catches up on the
    // existing ~60s notification-driven refresh cycle instead of forcing a full
    // route re-render here on every click.
  }

  function handleComposerChange(value: string, caret: number) {
    setText(value);
    setMentionToken(detectMentionToken(value, caret));
  }

  function pickMention(name: string) {
    if (!mentionToken) return;
    const before = text.slice(0, mentionToken.start);
    const after = text.slice(mentionToken.start + 1 + mentionToken.query.length);
    const next = `${before}@${name} ${after}`;
    setText(next);
    setMentionToken(null);
    requestAnimationFrame(() => {
      const pos = before.length + name.length + 2;
      composerRef.current?.focus();
      composerRef.current?.setSelectionRange(pos, pos);
    });
  }

  function handleSend() {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;
    setSendError("");
    startSendTransition(async () => {
      const result = await sendMessage(selectedId, trimmed);
      if (result.error) {
        setSendError(result.error);
        return;
      }
      setText("");
      setMentionToken(null);
      await refreshMessages(selectedId);
      refreshConversations();
    });
  }

  function startEditingMessage(m: ChatMessage) {
    setEditingMessageId(m.id);
    setEditDraft(m.text);
    setEditError("");
  }

  function submitEdit() {
    if (!editingMessageId) return;
    const trimmed = editDraft.trim();
    if (!trimmed) return;
    startEditTransition(async () => {
      const result = await editMessage(editingMessageId, trimmed);
      if (result.error) {
        setEditError(result.error);
        return;
      }
      setEditingMessageId(null);
      refreshMessages(selectedId);
    });
  }

  function handleDeleteMessage(messageId: string) {
    if (!window.confirm("Delete this message? This cannot be undone.")) return;
    startDeleteTransition(async () => {
      const result = await deleteMessage(messageId);
      if (!result.error) refreshMessages(selectedId);
    });
  }

  function handleDeleteGroup(conversationId: string) {
    if (!window.confirm("Delete this group for everyone? This cannot be undone.")) return;
    setGroupActionError("");
    startGroupDeleteTransition(async () => {
      const result = await deleteGroup(conversationId);
      if (result.error) {
        setGroupActionError(result.error);
        return;
      }
      selectConversation("team");
      refreshConversations();
    });
  }

  const canManageMembers =
    selectedConversation?.kind === "group" &&
    (selectedConversation.created_by === me.id || me.role === "owner_manager");
  const canDeleteGroup = canManageMembers;

  const searchQuery = messageSearch.trim().toLowerCase();
  const visibleMessages = searchQuery
    ? messages.filter(
        (m) =>
          m.text.toLowerCase().includes(searchQuery) ||
          (nameById.get(m.sender_id)?.name ?? "").toLowerCase().includes(searchQuery)
      )
    : messages;

  return (
    <div className="chat-workspace ta-card overflow-hidden grid grid-cols-1 lg:grid-cols-[280px_1fr] h-[min(70dvh,560px)] sm:h-[min(75dvh,640px)] lg:h-[min(78dvh,720px)] min-h-[420px]">
      {/* Conversation list */}
      <aside
        className={`border-[var(--ta-border)] lg:border-r flex flex-col min-h-0 ${
          mobileShowChat ? "hidden lg:flex" : "flex"
        }`}
      >
        <div className="flex-1 overflow-y-auto">
          <button
            type="button"
            onClick={() => selectConversation("team")}
            className={`mx-2 mt-2 flex w-[calc(100%-1rem)] items-center gap-2.5 rounded-2xl px-3.5 py-3 text-left text-sm transition-colors cursor-pointer ${
              selectedId === "team"
                ? "bg-[var(--ta-brand-wash)] text-[var(--ta-brand)] font-semibold"
                : "text-[var(--ta-ink)] hover:bg-[var(--ta-surface-subtle)]"
            }`}
          >
            <UsersNavIcon className="h-4 w-4 shrink-0" />
            <span className="min-w-0 flex-1 truncate">Whole Team</span>
            <UnreadBadge count={teamUnread} />
          </button>

          <div className="px-4 pt-3.5 pb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--ta-ink-muted)]">
              Groups
            </span>
            <button
              type="button"
              onClick={() => setShowGroupModal(true)}
              aria-label="New group"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--ta-ink-muted)] hover:bg-[var(--ta-surface-subtle)] hover:text-[var(--ta-ink)] cursor-pointer"
            >
              <PlusIcon className="h-3.5 w-3.5" />
            </button>
          </div>
          {groups.length === 0 && (
            <p className="px-4 pb-2 text-xs text-[var(--ta-ink-muted)]">No groups yet.</p>
          )}
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => selectConversation(g.id)}
              className={`mx-2 flex w-[calc(100%-1rem)] items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                selectedId === g.id
                  ? "bg-[var(--ta-brand-wash)] text-[var(--ta-brand)] font-semibold"
                  : "text-[var(--ta-ink)] hover:bg-[var(--ta-surface-subtle)]"
              }`}
            >
              <span className="min-w-0 flex-1 truncate">{g.name}</span>
              <UnreadBadge count={g.unread_count} />
            </button>
          ))}

          <div className="px-4 pt-3.5 pb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--ta-ink-muted)]">
              Direct Messages
            </span>
            <button
              type="button"
              onClick={() => setShowDMModal(true)}
              aria-label="New direct message"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--ta-ink-muted)] hover:bg-[var(--ta-surface-subtle)] hover:text-[var(--ta-ink)] cursor-pointer"
            >
              <PlusIcon className="h-3.5 w-3.5" />
            </button>
          </div>
          {dms.length === 0 && (
            <p className="px-4 pb-3 text-xs text-[var(--ta-ink-muted)]">No direct messages yet.</p>
          )}
          {dms.map((dm) => {
            const partner = nameById.get(dm.member_ids.find((id) => id !== me.id) ?? "");
            return (
              <button
                key={dm.id}
                type="button"
                onClick={() => selectConversation(dm.id)}
                className={`mx-2 flex w-[calc(100%-1rem)] items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                  selectedId === dm.id
                    ? "bg-[var(--ta-brand-wash)] text-[var(--ta-brand)] font-semibold"
                    : "text-[var(--ta-ink)] hover:bg-[var(--ta-surface-subtle)]"
                }`}
              >
                <Avatar name={dmPartnerName(dm)} src={partner?.avatar_url} size="xs" />
                <span className="min-w-0 flex-1 truncate">{dmPartnerName(dm)}</span>
                <UnreadBadge count={dm.unread_count} />
              </button>
            );
          })}
        </div>
      </aside>

      {/* Message thread */}
      <section className={`flex flex-col min-h-0 ${mobileShowChat ? "flex" : "hidden lg:flex"}`}>
        <header className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--ta-border)]">
          <button
            type="button"
            onClick={() => setMobileShowChat(false)}
            className="lg:hidden text-xs font-medium text-[var(--ta-ink-secondary)] hover:text-[var(--ta-ink)] cursor-pointer"
          >
            Back
          </button>
          <h3 className="min-w-0 flex-1 text-sm font-semibold text-[var(--ta-ink)] truncate">
            {selectedId === "team"
              ? "Whole Team"
              : selectedConversation
                ? selectedConversation.kind === "group"
                  ? selectedConversation.name
                  : dmPartnerName(selectedConversation)
                : "Conversation"}
          </h3>
          <div className="relative ml-2 w-[118px] shrink-0 sm:w-auto sm:min-w-0 sm:flex-1 sm:max-w-[190px]">
            <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ta-ink-muted)]" />
            <input
              type="search"
              value={messageSearch}
              onChange={(e) => setMessageSearch(e.target.value)}
              placeholder="Search messages…"
              aria-label="Search messages in this conversation"
              className="h-8 w-full rounded-full border border-[var(--ta-border)] bg-[var(--ta-surface)] pl-8 pr-2.5 text-xs outline-none focus:border-[var(--ta-brand)]"
            />
          </div>
          {searchQuery && (
            <span className="shrink-0 text-[11px] tabular-nums text-[var(--ta-ink-muted)]" role="status">
              {visibleMessages.length} match{visibleMessages.length === 1 ? "" : "es"}
            </span>
          )}
          {selectedConversation?.kind === "group" && (
            <GroupOverflowMenu
              canManageMembers={canManageMembers}
              canDelete={canDeleteGroup}
              onViewMembers={() =>
                canManageMembers ? setEditingGroupId(selectedConversation.id) : setViewingGroupId(selectedConversation.id)
              }
              onDelete={() => handleDeleteGroup(selectedConversation.id)}
            />
          )}
        </header>
        {groupActionError && (
          <p role="alert" className="px-4 pt-2 text-xs text-[var(--ta-blocked)]">
            {groupActionError}
          </p>
        )}

        <div ref={logRef} role="log" aria-live="polite" className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {messagesError && (
            <p role="alert" className="text-xs text-[var(--ta-blocked)]">
              {messagesError}
            </p>
          )}
          {!messagesError && messages.length === 0 && (
            <p className="text-center text-xs text-[var(--ta-ink-muted)] py-6">No messages yet.</p>
          )}
          {searchQuery && visibleMessages.length === 0 && messages.length > 0 && (
            <p className="text-center text-xs text-[var(--ta-ink-muted)] py-6">
              No messages match “{messageSearch.trim()}”.{" "}
              <button type="button" onClick={() => setMessageSearch("")} className="font-semibold text-[var(--ta-brand)] underline underline-offset-2 cursor-pointer">
                Clear search
              </button>
            </p>
          )}
          {visibleMessages.map((m) => {
            const sender = nameById.get(m.sender_id);
            const isMine = m.sender_id === me.id;
            const isEditing = editingMessageId === m.id;
            const canEdit =
              isMine &&
              !m.deleted &&
              now !== null &&
              now - new Date(m.created_at).getTime() <= EDIT_WINDOW_MS;
            return (
              <div key={m.id} className={`group flex items-start gap-2.5 ${isMine ? "flex-row-reverse" : ""}`}>
                <Avatar name={sender?.name ?? "?"} src={sender?.avatar_url} size="xs" />
                <div
                  className={`max-w-[75%] px-3.5 py-2.5 text-sm ${
                    m.deleted
                      ? "chat-bubble-other bg-[var(--ta-surface-subtle)] text-[var(--ta-ink-muted)] italic"
                      : isMine
                        ? "chat-bubble-mine bg-[var(--ta-dark-panel)] text-white"
                        : "chat-bubble-other bg-[var(--ta-card-bg,var(--ta-surface))] backdrop-blur-md text-[var(--ta-ink)] shadow-[var(--ta-shadow-xs)]"
                  }`}
                >
                  <div className={`flex items-center gap-2 text-[11px] font-semibold mb-0.5 ${isMine && !m.deleted ? "text-white/80" : "text-[var(--ta-ink-muted)]"}`}>
                    <span>{isMine ? "You" : sender?.name ?? "Former or unavailable teammate"}</span>
                    {!m.deleted && !isEditing && isMine && (
                      <span className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center gap-1.5">
                        {canEdit && (
                          <button
                            type="button"
                            aria-label="Edit message"
                            onClick={() => startEditingMessage(m)}
                            className="inline-flex h-4 w-4 items-center justify-center text-white/80 hover:text-white cursor-pointer"
                          >
                            <EditIcon className="h-3 w-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label="Delete message"
                          onClick={() => handleDeleteMessage(m.id)}
                          className="inline-flex h-4 w-4 items-center justify-center text-white/80 hover:text-white cursor-pointer"
                        >
                          <TrashIcon className="h-3 w-3" />
                        </button>
                      </span>
                    )}
                  </div>

                  {m.deleted ? (
                    <p>This message has been deleted.</p>
                  ) : isEditing ? (
                    <div className="space-y-1.5">
                      <input
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                        maxLength={MAX_MESSAGE_LENGTH}
                        className="w-full rounded-lg border border-white/30 bg-white/10 px-2 py-1 text-sm text-white placeholder:text-white/60 focus:outline-none"
                        autoFocus
                      />
                      {editError && <p className="text-[11px] text-white">{editError}</p>}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={submitEdit}
                          className="text-[11px] font-semibold text-white underline cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingMessageId(null)}
                          className="text-[11px] font-semibold text-white/80 underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap break-words">
                      {splitMentionSegments(m.text, mentionTargets).map((seg, i) =>
                        seg.kind === "mention" ? (
                          <strong key={i} className={isMine ? "text-white" : "text-[var(--ta-brand)]"}>
                            {seg.text}
                          </strong>
                        ) : (
                          <span key={i}>{seg.text}</span>
                        )
                      )}
                    </p>
                  )}

                  {!m.deleted && !isEditing && (
                    <div className={`text-[10px] mt-1 ${isMine ? "text-white/70" : "text-[var(--ta-ink-muted)]"}`}>
                      {formatTime(m.created_at)}
                      {m.edited && " · edited"}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <footer className="border-t border-[var(--ta-border)] p-3 relative">
          {sendError && (
            <p role="alert" className="mb-2 text-xs text-[var(--ta-blocked)]">
              {sendError}
            </p>
          )}
          {mentionMatches.length > 0 && (
            <div className="absolute bottom-full left-3 right-3 mb-1.5 max-h-48 overflow-y-auto rounded-xl border border-[var(--ta-border)] bg-[var(--ta-surface)] p-1.5 shadow-[0_12px_32px_-8px_rgba(16,24,40,0.2)]">
              {mentionMatches.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => pickMention(t.name)}
                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm text-[var(--ta-ink)] hover:bg-[var(--ta-surface-subtle)] cursor-pointer"
                >
                  <Avatar name={t.name} src={t.avatar_url} size="xs" />
                  <span className="min-w-0 flex-1 truncate">{t.name}</span>
                </button>
              ))}
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-end gap-2"
          >
            <label className="sr-only" htmlFor="chat-composer">
              Message
            </label>
            <input
              ref={composerRef}
              id="chat-composer"
              value={text}
              onChange={(e) => handleComposerChange(e.target.value, e.target.selectionStart ?? e.target.value.length)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && mentionMatches.length > 0) {
                  e.preventDefault();
                  pickMention(mentionMatches[0].name);
                } else if (e.key === "Escape" && mentionToken) {
                  setMentionToken(null);
                }
              }}
              maxLength={MAX_MESSAGE_LENGTH}
              placeholder="Message... use @ to tag"
              className="ta-input min-w-0 flex-1 rounded-full text-sm"
              disabled={isSending}
            />
            <button
              type="submit"
              disabled={isSending || !text.trim()}
              aria-label="Send"
              className="ui-button ui-button-primary h-10 w-10 shrink-0 !px-0"
            >
              <SendIcon className="h-4 w-4" />
            </button>
          </form>
        </footer>
      </section>

      {showGroupModal && (
        <GroupMembersModal
          mode="create"
          teammates={otherTeammates}
          initialMemberIds={[]}
          onClose={() => setShowGroupModal(false)}
          onCreated={(id) => {
            setShowGroupModal(false);
            refreshConversations().then(() => selectConversation(id));
          }}
        />
      )}

      {editingGroupId && selectedConversation && selectedConversation.id === editingGroupId && (
        <GroupMembersModal
          mode="edit"
          teammates={otherTeammates}
          initialMemberIds={selectedConversation.member_ids.filter((id) => id !== me.id)}
          conversationId={editingGroupId}
          onClose={() => setEditingGroupId(null)}
          onUpdated={() => {
            setEditingGroupId(null);
            refreshConversations();
          }}
        />
      )}

      {viewingGroupId && selectedConversation && selectedConversation.id === viewingGroupId && (
        <GroupMembersModal
          mode="view"
          teammates={selectedConversation.member_ids
            .map((id) => nameById.get(id))
            .filter((p): p is Profile => Boolean(p))}
          initialMemberIds={[]}
          onClose={() => setViewingGroupId(null)}
        />
      )}

      {showDMModal && (
        <NewDirectMessageModal
          teammates={otherTeammates}
          onClose={() => setShowDMModal(false)}
          onStarted={(id) => {
            setShowDMModal(false);
            refreshConversations().then(() => selectConversation(id));
          }}
        />
      )}
    </div>
  );
}
