// Shared by the chat server actions and the AppShell nav badge, so both
// agree on exactly what counts as "unread": messages from someone else,
// sent after this viewer's own last-read mark for that conversation.

import { ObjectId } from "mongodb";
import { chatConversationsCollection, chatMessagesCollection, chatReadsCollection } from "@/lib/db";
import type { Profile } from "@/lib/types";

export interface UnreadCounts {
  total: number;
  byConversation: Record<string, number>;
}

export async function getUnreadCounts(me: Profile): Promise<UnreadCounts> {
  const myId = new ObjectId(me.id);

  const conversations = await chatConversationsCollection();
  const myConvoDocs = await conversations
    .find({ team: me.team, member_ids: myId }, { projection: { _id: 1 } })
    .toArray();

  const targets: (ObjectId | "team")[] = ["team", ...myConvoDocs.map((d) => d._id)];

  const byConversation: Record<string, number> = {};
  for (const target of targets) byConversation[String(target)] = 0;

  const reads = await chatReadsCollection();
  const messages = await chatMessagesCollection();

  // One round trip for read marks, one for candidate messages — instead of a
  // countDocuments per conversation — so this stays cheap however many
  // conversations the viewer is in (this runs on every page load).
  const [readDocs, candidates] = await Promise.all([
    reads.find({ user_id: myId, conversation_id: { $in: targets } }).toArray(),
    messages
      .find(
        { team: me.team, conversation_id: { $in: targets }, sender_id: { $ne: myId } },
        { projection: { conversation_id: 1, created_at: 1 } }
      )
      .toArray(),
  ]);
  const lastReadByTarget = new Map(readDocs.map((r) => [String(r.conversation_id), r.last_read_at]));

  let total = 0;
  for (const msg of candidates) {
    const key = String(msg.conversation_id);
    const since = lastReadByTarget.get(key) ?? new Date(0);
    if (msg.created_at > since) {
      byConversation[key] = (byConversation[key] ?? 0) + 1;
      total += 1;
    }
  }

  return { total, byConversation };
}
