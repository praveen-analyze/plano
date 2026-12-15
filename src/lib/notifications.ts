// Assignment notifications for the header bell — one parallel wave of
// queries. When fewer than the 50-doc limit match, the unread count is
// derived from those docs instead of a second countDocuments round trip.

import { ObjectId, type Filter } from "mongodb";
import { profilesCollection, tasksCollection, type TaskDoc } from "@/lib/db";
import type { Profile } from "@/lib/types";

export interface AssignmentNotificationsData {
  items: { id: string; text: string; created: string; unread: boolean }[];
  unread: number;
  through: string;
}

const NOTIFICATION_LIMIT = 50;

export async function getAssignmentNotificationsFor(
  me: Profile
): Promise<AssignmentNotificationsData> {
  const through = new Date();
  const filter: Filter<TaskDoc> = {
    team: me.team,
    is_self_assigned: false,
    deleted_at: null,
    created_at: { $lte: through },
    // A task's assignment notification goes only to its assignee — never to
    // whoever assigned it, and never to any other teammate.
    assigned_to: new ObjectId(me.id),
  };
  // Self assignments never generate notifications, including hidden self tasks.
  const [profiles, tasks] = await Promise.all([profilesCollection(), tasksCollection()]);
  const [profile, docs, people] = await Promise.all([
    profiles.findOne({ _id: new ObjectId(me.id) }),
    tasks.find(filter).sort({ created_at: -1 }).limit(NOTIFICATION_LIMIT).toArray(),
    profiles.find({ team: me.team }, { projection: { name: 1 } }).toArray(),
  ]);
  const seen = profile?.notifications_seen_at ?? new Date(0);
  const unread =
    docs.length < NOTIFICATION_LIMIT
      ? docs.filter((t) => t.created_at > seen).length
      : await tasks.countDocuments({ ...filter, created_at: { $gt: seen, $lte: through } });
  const names = new Map(people.map((p) => [p._id.toString(), p.name]));
  const items = docs.map((t) => ({
    id: t._id.toString(),
    text: `${names.get(t.assigned_by?.toString() ?? "") ?? "Someone"} assigned "${t.title}" to ${names.get(t.assigned_to?.toString() ?? "") ?? "a teammate"}.`,
    created: t.created_at.toISOString(),
    unread: t.created_at > seen,
  }));
  return { items, unread, through: through.toISOString() };
}
