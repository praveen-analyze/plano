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

// Counts are computed server-side with countDocuments per conversation
// (run in parallel), never by transferring message history to the app —
// this runs on every page load. `knownConversationIds` lets callers that
// already fetched the conversation list (chat page) skip re-fetching it.
export async function getUnreadCounts(
  me: Profile,
  knownConversationIds?: ObjectId[]
): Promise<UnreadCounts> {
  const myId = new ObjectId(me.id);

  const conversations = await chatConversationsCollection();
  const reads = await chatReadsCollection();
  const messages = await chatMessagesCollection();

  const [convoDocs, readDocs] = await Promise.all([
    knownConversationIds
      ? Promise.resolve(knownConversationIds.map((_id) => ({ _id })))
      : conversations
          .find({ team: me.team, member_ids: myId }, { projection: { _id: 1 } })
          .toArray(),
    reads.find({ user_id: myId }).toArray(),
  ]);

  const targets: (ObjectId | "team")[] = ["team", ...convoDocs.map((d) => d._id)];
  const lastReadByTarget = new Map(readDocs.map((r) => [String(r.conversation_id), r.last_read_at]));

  const counts = await Promise.all(
    targets.map((target) =>
      messages.countDocuments({
        team: me.team,
        conversation_id: target,
        sender_id: { $ne: myId },
        created_at: { $gt: lastReadByTarget.get(String(target)) ?? new Date(0) },
      })
    )
  );

  const byConversation: Record<string, number> = {};
  let total = 0;
  targets.forEach((target, i) => {
    byConversation[String(target)] = counts[i];
    total += counts[i];
  });

  return { total, byConversation };
}
