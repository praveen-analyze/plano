// Server-side AI guardrails: per-user rate limiting, usage logging,
// Groq calls with timeouts and bounded context. The API key is read only
// on the server and never sent to the client.

import { aiUsageLogsCollection } from "@/lib/db";
import { ObjectId } from "mongodb";
import type { Team } from "@/lib/types";

const windows = new Map<string, number[]>();

export function checkAiRateLimit(userId: string, limit = 10, windowMs = 60_000): boolean {
  const now = Date.now();
  const cutoff = now - windowMs;
  const list = (windows.get(userId) ?? []).filter((t) => t > cutoff);
  if (list.length >= limit) {
    windows.set(userId, list);
    return false;
  }
  list.push(now);
  windows.set(userId, list);
  if (windows.size > 5000) {
    for (const [k, v] of windows) if (!v.some((t) => t > cutoff)) windows.delete(k);
  }
  return true;
}

export async function logAiUsage(opts: {
  userId: string;
  team: Team;
  kind: string;
  provider: string;
  success: boolean;
  latencyMs?: number | null;
}) {
  try {
    const coll = await aiUsageLogsCollection();
    await coll.insertOne({
      user_id: new ObjectId(opts.userId),
      team: opts.team,
      kind: opts.kind,
      provider: opts.provider,
      success: opts.success,
      latency_ms: opts.latencyMs ?? null,
      created_at: new Date(),
    });
  } catch {
    // Usage logging is best-effort.
  }
}

export function groqModel(): string {
  return process.env.GROQ_MODEL || "openai/gpt-oss-120b";
}

export async function groqChat(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  opts: { temperature?: number; maxCompletionTokens?: number; timeoutMs?: number } = {}
): Promise<string | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(opts.timeoutMs ?? 30_000),
      body: JSON.stringify({
        model: groqModel(),
        temperature: opts.temperature ?? 0.2,
        max_completion_tokens: opts.maxCompletionTokens ?? 2500,
        messages,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data?.choices?.[0]?.message?.content;
    return typeof content === "string" && content.trim() ? content : null;
  } catch {
    return null;
  }
}

/** Truncate a JSON context payload to a safe character budget. */
export function boundContext(json: string, maxChars = 60_000): string | null {
  if (json.length <= maxChars) return json;
  return null;
}
