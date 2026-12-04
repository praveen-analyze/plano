// Shared by the chat composer (client) and the sendMessage server action, so a
// tag only ever resolves against a real teammate's exact name — never free text.

export interface Nameable {
  id: string;
  name: string;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function mentionPattern(names: string[]): RegExp | null {
  const unique = [...new Set(names.filter((n) => n.trim().length > 0))].sort(
    (a, b) => b.length - a.length
  );
  if (unique.length === 0) return null;
  // Longest names first so "Ashwin S" matches whole, not just "Ashwin".
  return new RegExp(`@(${unique.map(escapeRegExp).join("|")})(?![\\w'’-])`, "g");
}

export function extractMentionIds(text: string, teammates: Nameable[]): string[] {
  const byName = new Map(teammates.map((t) => [t.name, t.id]));
  const pattern = mentionPattern(teammates.map((t) => t.name));
  if (!pattern) return [];
  const found: string[] = [];
  for (const match of text.matchAll(pattern)) {
    const id = byName.get(match[1]);
    if (id && !found.includes(id)) found.push(id);
  }
  return found;
}

export type MentionSegment = { kind: "text"; text: string } | { kind: "mention"; text: string };

export function splitMentionSegments(text: string, teammates: Nameable[]): MentionSegment[] {
  const pattern = mentionPattern(teammates.map((t) => t.name));
  if (!pattern) return [{ kind: "text", text }];
  const segments: MentionSegment[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > lastIndex) segments.push({ kind: "text", text: text.slice(lastIndex, index) });
    segments.push({ kind: "mention", text: match[0] });
    lastIndex = index + match[0].length;
  }
  if (lastIndex < text.length) segments.push({ kind: "text", text: text.slice(lastIndex) });
  return segments;
}
