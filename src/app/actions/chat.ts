"use server";

import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import {
  chatConversationsCollection,
  chatConversationToJSON,
  chatMessagesCollection,
  chatMessageToJSON,
  chatReadsCollection,
  profilesCollection,
  type ChatConversationDoc,
} from "@/lib/db";
import { getUnreadCounts } from "@/lib/chat-unread";
import { extractMentionIds } from "@/lib/mentions";
import type { ChatConversation, ChatMessage, Profile, Team } from "@/lib/types";

const MAX_MESSAGE_LENGTH = 2000;
const MAX_GROUP_NAME_LENGTH = 60;
const MAX_GROUP_MEMBERS = 50;
const EDIT_WINDOW_MS = 15 * 60 * 1000;

// Admins have no task board and no seat in team chat, same as the dashboard.
async function requireChatUser(): Promise<Profile | null> {
  const me = await getCurrentUser();
  if (!me || me.role === "admin") return null;
  return me;
}

// Tag/membership targets are always resolved against real, existing profiles
// in the same team — never free text, and never another team's roster.
async function existingTeammateIds(team: Team, ids: string[]): Promise<string[]> {
  const unique = [...new Set(ids)].filter((id) => ObjectId.isValid(id));
  if (unique.length === 0) return [];
  const profiles = await profilesCollection();
  const found = await profiles
    .find(
      { team, role: { $ne: "admin" }, _id: { $in: unique.map((id) => new ObjectId(id)) } },
      { projection: { _id: 1 } }
    )
    .toArray();
  const foundSet = new Set(found.map((f) => f._id.toString()));
  return unique.filter((id) => foundSet.has(id));
}

async function teammateMentionTargets(team: Team): Promise<{ id: string; name: string }[]> {
  const profiles = await profilesCollection();
  const docs = await profiles
    .find({ team, role: { $ne: "admin" } }, { projection: { name: 1 } })
    .toArray();
  return docs.map((p) => ({ id: p._id.toString(), name: p.name }));
}

export async function createGroup(formData: FormData) {
  const me = await requireChatUser();
  if (!me) return { error: "Not authorized." };

  const name = String(formData.get("name") || "").trim().slice(0, MAX_GROUP_NAME_LENGTH);
  if (!name) return { error: "Group name is required." };

  const memberIds = await existingTeammateIds(me.team, formData.getAll("member_ids").map(String));
  if (memberIds.length === 0) return { error: "Pick at least one existing teammate to add." };

  const allMembers = Array.from(new Set([...memberIds, me.id]));
  if (allMembers.length > MAX_GROUP_MEMBERS) {
    return { error: `Groups are limited to ${MAX_GROUP_MEMBERS} members.` };
  }

  const conversations = await chatConversationsCollection();
  const inserted = await conversations.insertOne({
    team: me.team,
    kind: "group",
    name,
    member_ids: allMembers.map((id) => new ObjectId(id)),
    created_by: new ObjectId(me.id),
    created_at: new Date(),
    last_message_at: null,
  });

  revalidatePath("/chat");
  return { success: true, id: inserted.insertedId.toString() };
}

export async function updateGroupMembers(conversationId: string, memberIds: string[]) {
  const me = await requireChatUser();
  if (!me) return { error: "Not authorized." };
  if (!ObjectId.isValid(conversationId)) return { error: "Invalid group." };

  const conversations = await chatConversationsCollection();
  const convo = await conversations.findOne({
    _id: new ObjectId(conversationId),
    team: me.team,
    kind: "group",
  });
  if (!convo) return { error: "Group not found." };

  const isCreator = convo.created_by.toString() === me.id;
  if (!isCreator && me.role !== "owner_manager") {
    return { error: "Only the group's creator or an Owner/Manager can edit members." };
  }

  const validated = await existingTeammateIds(me.team, memberIds);
  const allMembers = Array.from(new Set([...validated, convo.created_by.toString()]));
  if (allMembers.length > MAX_GROUP_MEMBERS) {
    return { error: `Groups are limited to ${MAX_GROUP_MEMBERS} members.` };
  }

  await conversations.updateOne(
    { _id: convo._id },
    { $set: { member_ids: allMembers.map((id) => new ObjectId(id)) } }
  );

  revalidatePath("/chat");
  return { success: true };
}

export async function deleteGroup(conversationId: string) {
  const me = await requireChatUser();
  if (!me) return { error: "Not authorized." };
  if (!ObjectId.isValid(conversationId)) return { error: "Invalid group." };

  const conversations = await chatConversationsCollection();
  const convo = await conversations.findOne({
    _id: new ObjectId(conversationId),
    team: me.team,
    kind: "group",
  });
  if (!convo) return { error: "Group not found." };

  const isCreator = convo.created_by.toString() === me.id;
  if (!isCreator && me.role !== "owner_manager") {
    return { error: "Only the group's creator or an Owner/Manager can delete this group." };
  }

  await conversations.deleteOne({ _id: convo._id });

  const messages = await chatMessagesCollection();
  await messages.deleteMany({ team: me.team, conversation_id: convo._id });

  const reads = await chatReadsCollection();
  await reads.deleteMany({ team: me.team, conversation_id: convo._id });

  revalidatePath("/chat");
  return { success: true };
}

export async function startDirectMessage(otherId: string) {
  const me = await requireChatUser();
  if (!me) return { error: "Not authorized." };
  if (!ObjectId.isValid(otherId) || otherId === me.id) return { error: "Invalid teammate." };

  const [valid] = await existingTeammateIds(me.team, [otherId]);
  if (!valid) return { error: "That teammate isn't available." };

  const conversations = await chatConversationsCollection();
  const meObjectId = new ObjectId(me.id);
  const otherObjectId = new ObjectId(valid);

  const existing = await conversations.findOne({
    team: me.team,
    kind: "dm",
    member_ids: { $all: [meObjectId, otherObjectId], $size: 2 },
  });
  if (existing) return { success: true, id: existing._id.toString() };

  const inserted = await conversations.insertOne({
    team: me.team,
    kind: "dm",
    name: null,
    member_ids: [meObjectId, otherObjectId],
    created_by: meObjectId,
    created_at: new Date(),
    last_message_at: null,
  });

  revalidatePath("/chat");
  return { success: true, id: inserted.insertedId.toString() };
}

export async function getConversations(): Promise<{
  error?: string;
  conversations?: ChatConversation[];
  teamUnreadCount?: number;
}> {
  const me = await requireChatUser();
  if (!me) return { error: "Not authorized." };

  const conversations = await chatConversationsCollection();
  const docs = await conversations
    .find({ team: me.team, member_ids: new ObjectId(me.id) })
    .sort({ last_message_at: -1, created_at: -1 })
    .toArray();

  const { byConversation } = await getUnreadCounts(
    me,
    docs.map((d) => d._id)
  );

  return {
    conversations: docs.map((doc) => chatConversationToJSON(doc, byConversation[doc._id.toString()] ?? 0)),
    teamUnreadCount: byConversation["team"] ?? 0,
  };
}

async function resolveConversationAccess(
  me: Profile,
  conversationId: string
): Promise<{ ok: true; filterValue: ObjectId | "team" } | { ok: false }> {
  if (conversationId === "team") return { ok: true, filterValue: "team" };
  if (!ObjectId.isValid(conversationId)) return { ok: false };

  const conversations = await chatConversationsCollection();
  const convo: (ChatConversationDoc & { _id: ObjectId }) | null = await conversations.findOne({
    _id: new ObjectId(conversationId),
    team: me.team,
  });
  if (!convo) return { ok: false };

  const isMember = convo.member_ids.some((id) => id.toString() === me.id);
  if (!isMember) return { ok: false };

  return { ok: true, filterValue: convo._id };
}

export async function getMessages(
  conversationId: string
): Promise<{ error?: string; messages?: ChatMessage[] }> {
  const me = await requireChatUser();
  if (!me) return { error: "Not authorized." };

  const access = await resolveConversationAccess(me, conversationId);
  if (!access.ok) return { error: "Conversation not found." };

  const messages = await chatMessagesCollection();
  const docs = await messages
    .find({ team: me.team, conversation_id: access.filterValue })
    .sort({ created_at: -1 })
    .limit(200)
    .toArray();

  return { messages: docs.reverse().map(chatMessageToJSON) };
}

export async function markConversationRead(conversationId: string) {
  const me = await requireChatUser();
  if (!me) return { error: "Not authorized." };

  const access = await resolveConversationAccess(me, conversationId);
  if (!access.ok) return { error: "Conversation not found." };

  const reads = await chatReadsCollection();
  await reads.updateOne(
    { user_id: new ObjectId(me.id), conversation_id: access.filterValue },
    { $set: { team: me.team, last_read_at: new Date() } },
    { upsert: true }
  );

  return { success: true };
}

export async function sendMessage(conversationId: string, text: string) {
  const me = await requireChatUser();
  if (!me) return { error: "Not authorized." };

  const trimmed = String(text || "").trim().slice(0, MAX_MESSAGE_LENGTH);
  if (!trimmed) return { error: "Message can't be empty." };

  // The whole-team channel needs no group to post in — every team member
  // (any role) can both read and send here.
  const access = await resolveConversationAccess(me, conversationId);
  if (!access.ok) return { error: "Conversation not found." };

  const teammates = await teammateMentionTargets(me.team);
  const mentionIds = extractMentionIds(trimmed, teammates);

  const messages = await chatMessagesCollection();
  const now = new Date();
  await messages.insertOne({
    team: me.team,
    conversation_id: access.filterValue,
    sender_id: new ObjectId(me.id),
    text: trimmed,
    mention_ids: mentionIds.map((id) => new ObjectId(id)),
    created_at: now,
  });

  if (access.filterValue !== "team") {
    const conversations = await chatConversationsCollection();
    await conversations.updateOne({ _id: access.filterValue }, { $set: { last_message_at: now } });
  }

  revalidatePath("/chat");
  return { success: true };
}

export async function editMessage(messageId: string, text: string) {
  const me = await requireChatUser();
  if (!me) return { error: "Not authorized." };
  if (!ObjectId.isValid(messageId)) return { error: "Invalid message." };

  const trimmed = String(text || "").trim().slice(0, MAX_MESSAGE_LENGTH);
  if (!trimmed) return { error: "Message can't be empty." };

  const messages = await chatMessagesCollection();
  const existing = await messages.findOne({ _id: new ObjectId(messageId), team: me.team });
  if (!existing) return { error: "Message not found." };
  if (existing.sender_id.toString() !== me.id) return { error: "You can only edit your own messages." };
  if (existing.deleted_at) return { error: "This message has been deleted." };
  if (Date.now() - existing.created_at.getTime() > EDIT_WINDOW_MS) {
    return { error: "Messages can only be edited within 15 minutes of sending." };
  }

  const teammates = await teammateMentionTargets(me.team);
  const mentionIds = extractMentionIds(trimmed, teammates);

  await messages.updateOne(
    { _id: existing._id },
    { $set: { text: trimmed, mention_ids: mentionIds.map((id) => new ObjectId(id)), edited_at: new Date() } }
  );

  revalidatePath("/chat");
  return { success: true };
}

export async function deleteMessage(messageId: string) {
  const me = await requireChatUser();
  if (!me) return { error: "Not authorized." };
  if (!ObjectId.isValid(messageId)) return { error: "Invalid message." };

  const messages = await chatMessagesCollection();
  const existing = await messages.findOne({ _id: new ObjectId(messageId), team: me.team });
  if (!existing) return { error: "Message not found." };
  if (existing.sender_id.toString() !== me.id) return { error: "You can only delete your own messages." };

  if (!existing.deleted_at) {
    await messages.updateOne(
      { _id: existing._id },
      { $set: { text: "", mention_ids: [], deleted_at: new Date() } }
    );
    revalidatePath("/chat");
  }

  return { success: true };
}
