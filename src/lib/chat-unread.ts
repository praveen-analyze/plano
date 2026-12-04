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

  const reads = await chatReadsCollection();
  const readDocs = await reads.find({ user_id: myId, conversation_id: { $in: targets } }).toArray();
  const lastReadByTarget = new Map(readDocs.map((r) => [String(r.conversation_id), r.last_read_at]));

  const messages = await chatMessagesCollection();
  const byConversation: Record<string, number> = {};
  let total = 0;
  for (const target of targets) {
    const key = String(target);
    const since = lastReadByTarget.get(key) ?? new Date(0);
    const count = await messages.countDocuments({
      team: me.team,
      conversation_id: target,
      sender_id: { $ne: myId },
      created_at: { $gt: since },
    });
    byConversation[key] = count;
    total += count;
  }

  return { total, byConversation };
}
