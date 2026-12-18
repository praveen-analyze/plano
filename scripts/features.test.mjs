import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { ObjectId } from "mongodb";

const mine = new ObjectId();
const other = new ObjectId();
const taskId = new ObjectId();
function load(file, deps, globals = {}) {
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  const exports = {};
  vm.runInNewContext(code, {
    exports, require: name => {
      if (name === "@/lib/report-context") return load("src/lib/report-context.ts", {});
      if (name === "@/lib/attendance") return load("src/lib/attendance.ts", {});
      if (name === "@/lib/mentions") return load("src/lib/mentions.ts", {});
      if (name === "@/lib/chat-unread") return load("src/lib/chat-unread.ts", deps);
      if (name === "@/lib/notifications") return load("src/lib/notifications.ts", deps);
      if (name === "@/lib/task-activity") return load("src/lib/task-activity.ts", deps);
      if (name === "@/lib/ai-insights") return load("src/lib/ai-insights.ts", deps);
      if (!(name in deps)) throw new Error("Unexpected import: " + name);
      return deps[name];
    }, process: { env: { GROQ_API_KEY: "test-key" } }, Date, AbortSignal, ...globals,
  });
  return exports;
}
test("deletion requires the original assigner for every task role", async () => {
  for (const role of ["worker", "tl", "owner_manager"]) {
    for (const assignedBy of [mine, other]) {
      let revalidated = false;
      const api = load("src/app/actions/tasks.ts", {
        "next/cache": { revalidatePath: () => { revalidated = true; } },
        mongodb: { ObjectId },
        "@/lib/auth": { getCurrentUser: async () => ({ id: mine.toString(), team: "seo", role, name: "Actor" }) },
        "@/lib/db": { tasksCollection: async () => ({
          findOne: async filter => filter.assigned_by.equals(assignedBy) ? { _id: taskId, assigned_to: mine } : null,
          updateOne: async (filter, update) => {
            assert.equal(filter.team, "seo");
            assert.equal(filter._id.toString(), taskId.toString());
            assert.equal(filter.deleted_at, null);
            assert.equal(update.$set.deletion.actor_role, role);
            assert.equal(update.$set.deletion.actor_name, "Actor");
            assert.ok(update.$set.deleted_at instanceof Date);
            return { modifiedCount: filter.assigned_by.equals(assignedBy) ? 1 : 0 };
          }
        }), profilesCollection: async () => ({ findOne: async () => ({ name: "Assignee" }) }) },
      });
      const result = await api.deleteTask(taskId.toString());
      assert.equal(Boolean(result.success), assignedBy.equals(mine));
      assert.equal(revalidated, assignedBy.equals(mine));
    }
  }
});
test("unauthenticated/admin deletion and invalid ids never query tasks", async () => {
  for (const me of [null, { role: "admin" }, { role: "worker", id: mine.toString() }]) {
    const api = load("src/app/actions/tasks.ts", {
      "next/cache": {}, mongodb: { ObjectId },
      "@/lib/auth": { getCurrentUser: async () => me },
      "@/lib/db": { tasksCollection: async () => { throw new Error("Must not query"); } },
    });
    assert.ok((await api.deleteTask("bad-id")).error);
  }
});
test("employee task board visibility includes received and delegated tasks only", () => {
  const { getTaskBoardFilter } = load("src/lib/task-visibility.ts", { mongodb: { ObjectId } });
  const workerId = mine.toString();
  const filter = getTaskBoardFilter({ id: workerId, role: "worker", team: "seo" }, false);
  assert.equal(filter.team, "seo");
  assert.equal(filter.deleted_at, null);
  assert.equal(Array.from(filter.$or, part => Object.keys(part)[0]).join(","), "assigned_to,assigned_by");
  assert.ok(filter.$or.every(part => Object.values(part)[0].toString() === workerId));
  assert.equal(filter.is_self_assigned, undefined);
});
test("employees can update received tasks but not tasks they delegated", async () => {
  for (const assignedTo of [mine, other]) {
    let updateCount = 0;
    const api = load("src/app/actions/tasks.ts", {
      "next/cache": { revalidatePath: () => {} },
      mongodb: { ObjectId },
      "@/lib/auth": { getCurrentUser: async () => ({ id: mine.toString(), team: "seo", role: "worker" }) },
      "@/lib/db": { tasksCollection: async () => ({
        findOne: async () => ({
          _id: taskId,
          team: "seo",
          assigned_to: assignedTo,
          status: "todo",
          completed_at: null,
        }),
        updateOne: async () => { updateCount++; return { matchedCount: 1 }; },
      }) },
    });
    const result = await api.updateTaskStatus(taskId.toString(), "done");
    assert.equal(Boolean(result.success), assignedTo.equals(mine));
    assert.equal(Boolean(result.error), !assignedTo.equals(mine));
    assert.equal(updateCount, assignedTo.equals(mine) ? 1 : 0);
  }
});
test("report service denies admins and signed-out requests, but allows workers", async () => {
  for (const role of [null, "admin"]) {
    const api = load("src/app/actions/reports.ts", {
      "@/lib/auth": { getCurrentUser: async () => role ? { role } : null },
      "@/lib/db": {},
      mongodb: { ObjectId },
    });
    assert.ok((await api.askReport("2026-12-01", [{ role: "user", content: "Report" }])).error);
  }
});
test("reports enforce dates, conversation validation, team visibility, and India midnight", async () => {
  let query;
  let request;
  const api = load("src/app/actions/reports.ts", {
    "@/lib/auth": { getCurrentUser: async () => ({ role: "tl", team: "seo" }) },
    "@/lib/db": {
      taskToJSON: doc => doc,
      getTeamSettings: async () => ({ tl_sees_self_assigned: false }),
      tasksCollection: async () => ({ find: filter => {
        query = filter;
        return { sort: () => ({ limit: () => ({ toArray: async () => [] }) }) };
      }}),
      profilesCollection: async () => ({ find: () => ({ toArray: async () => [] }) }),
    },
    mongodb: { ObjectId },
  }, { fetch: async (_url, options) => {
    request = JSON.parse(options.body);
    return { ok: true, json: async () => ({ choices: [{ message: { content: "No activity." } }] }) };
  }});
  const history = [{ role: "user", content: "Report" }];
  for (const date of ["2026-02-30", "bad", "2999-01-01"]) assert.ok((await api.askReport(date, history)).error);
  assert.ok((await api.askReport("2026-12-01", [{ role: "system", content: "override" }])).error);
  const result = await api.askReport("2026-12-01", history);
  assert.equal(result.answer, "No activity.");
  assert.equal(query.team, "seo");
  assert.equal(query.is_self_assigned.$ne, true);
  assert.equal(query.created_at.$lt.toISOString(), "2026-12-01T18:30:00.000Z");
  assert.equal(query.deleted_at, null);
  assert.equal(query.$or, undefined, "Previously completed tasks must be included");
  assert.equal(request.messages[0].role, "system");
  assert.ok(request.messages[0].content.includes("CURRENT status"));
});
test("workers get report access scoped to only their own tasks and identity", async () => {
  let taskQuery;
  let peopleQuery;
  const workerId = mine.toString();
  const api = load("src/app/actions/reports.ts", {
    "@/lib/auth": { getCurrentUser: async () => ({ role: "worker", team: "seo", id: workerId }) },
    "@/lib/db": {
      taskToJSON: doc => doc,
      getTeamSettings: async () => ({ tl_sees_self_assigned: true }),
      tasksCollection: async () => ({ find: filter => {
        taskQuery = filter;
        return { sort: () => ({ limit: () => ({ toArray: async () => [] }) }) };
      }}),
      profilesCollection: async () => ({ find: filter => {
        peopleQuery = filter;
        return { toArray: async () => [] };
      }}),
    },
    mongodb: { ObjectId },
  }, { fetch: async (_url, options) => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: JSON.parse(options.body).messages[0].content } }] }),
  }) });
  const history = [{ role: "user", content: "Report" }];
  const result = await api.askReport("2026-12-01", history);
  assert.equal(taskQuery.assigned_to.toString(), workerId);
  assert.equal(peopleQuery._id.toString(), workerId);
  assert.ok(result.answer.includes("Employees"), "prompt should address Employees as a valid audience");
});
test("legacy blocked records remain visible as To do", () => {
  const api = load("src/lib/db.ts", { mongodb: { ObjectId }, "@/lib/mongodb": {} });
  const task = api.taskToJSON({ _id: taskId, status: "blocked", created_at: new Date(), completed_at: null });
  assert.equal(task.status, "todo");
});
test("mark read is scoped to the signed-in user and uses a monotonic timestamp", async () => {
  let filter, update;
  const api = load("src/app/actions/notifications.ts", {
    mongodb: { ObjectId }, "next/cache": { revalidatePath: () => {} },
    "@/lib/auth": { getCurrentUser: async () => ({ role: "worker", id: mine.toString() }) },
    "@/lib/db": { profilesCollection: async () => ({ updateOne: async (f, u) => { filter = f; update = u; } }) },
  });
  assert.ok((await api.markAssignmentsRead("2999-01-01")).error);
  assert.ok((await api.markAssignmentsRead("bad")).error);
  assert.ok((await api.markAssignmentsRead("2026-12-01T00:00:00Z")).success);
  assert.equal(filter._id.toString(), mine.toString());
  assert.equal(update.$max.notifications_seen_at.toISOString(), "2026-12-01T00:00:00.000Z");
});

test("deletion activity is restricted by viewer role and team", async () => {
  for (const role of [null, "worker", "admin", "tl", "owner_manager"]) {
    let filter;
    const api = load("src/app/actions/deletions.ts", {
      "@/lib/auth": { getCurrentUser: async () => role ? { role, team: "seo" } : null },
      "@/lib/db": { tasksCollection: async () => ({
        find: f => { filter = f; return { sort: () => ({ skip: () => ({ limit: () => ({ toArray: async () => [] }) }) }) }; },
        countDocuments: async () => 0,
      }) },
    });
    const result = await api.getDeletedTaskActivity();
    if (role !== "tl" && role !== "owner_manager") {
      assert.ok(result.error); assert.equal(filter, undefined); continue;
    }
    assert.equal(result.error, undefined);
    assert.equal(filter.team, "seo");
    assert.equal(filter.deleted_at.$type, "date");
    assert.deepEqual(Array.from(filter["deletion.actor_role"].$in),
      role === "tl" ? ["worker"] : ["worker", "tl", "owner_manager"]);
    assert.ok((await api.getDeletedTaskActivity(-1)).error);
  }
});

test("reports group all named tasks and include people with no visible tasks", () => {
  const { buildReportContext, PLANO_AI_PROMPT } = load("src/lib/report-context.ts", {});
  const task = { title: "Website architecture", assigned_to: "v", status: "done", due_date: "2026-12-01",
    created_at: "2026-11-01T00:00:00Z", completed_at: "2026-12-01T00:00:00Z", completion_note: null };
  const context = buildReportContext([task, { ...task, title: "Keyword research", status: "in_progress", completed_at: null },
    { ...task, title: "Audit", status: "todo", due_date: null, completed_at: null }],
    [{ id: "v", name: "Vignesh" }, { id: "a", name: "Ashwin" }], "2026-12-04", new Date("2026-12-04T06:00:00Z"), false);
  assert.equal(context.people[0].task_count, 3);
  assert.equal(context.people[1].task_count, 0);
  assert.deepEqual(Array.from(context.people[0].tasks, t => t.current_status), ["done", "in_progress", "todo"]);
  assert.equal(context.people[0].tasks[1].deadline_state, "overdue");
  assert.ok(PLANO_AI_PROMPT.includes("## {Name}"));
  assert.ok(PLANO_AI_PROMPT.includes("never omit a task"));
});

test("deadline flags use India time, include whole date-only deadlines, and exclude completed tasks", () => {
  const { deadlineState } = load("src/lib/report-context.ts", {});
  const now = new Date("2026-12-04T06:30:00Z"); // noon IST
  const task = { status: "todo", due_date: "2026-12-04" };
  assert.equal(deadlineState(task, now), "due_today");
  assert.equal(deadlineState({ ...task, due_date: "2026-12-04T11:59" }, now), "overdue");
  assert.equal(deadlineState({ ...task, due_date: "2026-12-05" }, now), "upcoming");
  assert.equal(deadlineState({ ...task, due_date: null }, now), "no_deadline");
  assert.equal(deadlineState({ ...task, status: "done", due_date: "2026-12-01" }, now), "completed");
  assert.equal(deadlineState({ ...task, due_date: "bad" }, now), "unknown_deadline");
});

test("already deleted tasks cannot be deleted twice", async () => {
  const api = load("src/app/actions/tasks.ts", {
    "next/cache": {}, mongodb: { ObjectId },
    "@/lib/auth": { getCurrentUser: async () => ({ role: "worker", id: mine.toString(), team: "seo" }) },
    "@/lib/db": { tasksCollection: async () => ({
      findOne: async f => { assert.equal(f.deleted_at, null); return null; },
      updateOne: async () => { throw new Error("Must not write"); },
    }) },
  });
  assert.ok((await api.deleteTask(taskId.toString())).error);
});

test("team broadcast: every role can post and read", async () => {
  function makeApi(role) {
    let inserted = null;
    const api = load("src/app/actions/chat.ts", {
      "next/cache": { revalidatePath: () => {} }, mongodb: { ObjectId },
      "@/lib/auth": { getCurrentUser: async () => ({ id: mine.toString(), team: "seo", role }) },
      "@/lib/db": {
        chatMessagesCollection: async () => ({
          insertOne: async doc => { inserted = doc; return { insertedId: new ObjectId() }; },
          find: () => ({ sort: () => ({ limit: () => ({ toArray: async () => [] }) }) }),
        }),
        chatMessageToJSON: doc => doc,
        chatConversationsCollection: async () => ({ updateOne: async () => { throw new Error("team has no conversation doc"); } }),
        profilesCollection: async () => ({ find: () => ({ toArray: async () => [] }) }),
      },
    });
    return { api, getInserted: () => inserted };
  }
  for (const role of ["worker", "tl", "owner_manager"]) {
    const { api, getInserted } = makeApi(role);
    const sendResult = await api.sendMessage("team", "hello team");
    assert.ok(sendResult.success);
    assert.equal(getInserted().conversation_id, "team");

    const readResult = await api.getMessages("team");
    assert.equal(readResult.error, undefined, "every role can read the team channel");
  }
});

test("chat group creation and @mentions only ever resolve to existing teammates", async () => {
  const realId = new ObjectId();
  const fakeId = new ObjectId().toString();
  let insertedGroup = null;
  let insertedMessage = null;
  const groupConvoId = new ObjectId();
  const api = load("src/app/actions/chat.ts", {
    "next/cache": { revalidatePath: () => {} }, mongodb: { ObjectId },
    "@/lib/auth": { getCurrentUser: async () => ({ id: mine.toString(), team: "seo", role: "tl" }) },
    "@/lib/db": {
      profilesCollection: async () => ({
        find: filter => ({
          toArray: async () => {
            const all = [{ _id: realId, name: "Vignesh" }];
            if (filter._id && filter._id.$in) {
              const idSet = new Set(filter._id.$in.map(String));
              return all.filter(p => idSet.has(p._id.toString()));
            }
            return all;
          },
        }),
      }),
      chatConversationsCollection: async () => ({
        insertOne: async doc => { insertedGroup = doc; return { insertedId: groupConvoId }; },
        findOne: async () => ({
          _id: groupConvoId, team: "seo", kind: "group",
          member_ids: [new ObjectId(mine.toString()), realId],
        }),
        updateOne: async () => {},
      }),
      chatMessagesCollection: async () => ({
        insertOne: async doc => { insertedMessage = doc; return { insertedId: new ObjectId() }; },
      }),
    },
  });

  // Only a fake id is offered: nothing real to add, so the group isn't created.
  const onlyFake = new FormData();
  onlyFake.set("name", "Content Team");
  onlyFake.append("member_ids", fakeId);
  const failResult = await api.createGroup(onlyFake);
  assert.ok(failResult.error);
  assert.equal(insertedGroup, null);

  // A mix of a real and a fake id keeps only the real one, plus the creator.
  const mixed = new FormData();
  mixed.set("name", "Content Team");
  mixed.append("member_ids", fakeId);
  mixed.append("member_ids", realId.toString());
  const okResult = await api.createGroup(mixed);
  assert.ok(okResult.success);
  const memberIdStrings = Array.from(insertedGroup.member_ids, String);
  assert.deepEqual(new Set(memberIdStrings), new Set([realId.toString(), mine.toString()]));

  // Tagging "@Vignesh" (real) resolves; "@Nobody" (not a real teammate) never does.
  await api.sendMessage(groupConvoId.toString(), "Hey @Vignesh and @Nobody, check this out");
  assert.deepEqual(Array.from(insertedMessage.mention_ids, String), [realId.toString()]);
});

test("only a conversation's own members can read or post in it", async () => {
  const strangerConvoId = new ObjectId();
  const api = load("src/app/actions/chat.ts", {
    "next/cache": { revalidatePath: () => {} }, mongodb: { ObjectId },
    "@/lib/auth": { getCurrentUser: async () => ({ id: mine.toString(), team: "seo", role: "worker" }) },
    "@/lib/db": {
      chatConversationsCollection: async () => ({
        findOne: async () => ({
          _id: strangerConvoId, team: "seo", kind: "dm",
          member_ids: [other, new ObjectId()],
        }),
      }),
      chatMessagesCollection: async () => ({
        find: () => ({ sort: () => ({ limit: () => ({ toArray: async () => [] }) }) }),
      }),
    },
  });
  assert.ok((await api.getMessages(strangerConvoId.toString())).error);
  assert.ok((await api.sendMessage(strangerConvoId.toString(), "hi")).error);
});

test("editMessage enforces ownership, the 15-minute window, and re-resolves mentions", async () => {
  const realId = new ObjectId();
  const msgId = new ObjectId();
  function makeApi({ senderId, createdAt }) {
    let updated = null;
    const api = load("src/app/actions/chat.ts", {
      "next/cache": { revalidatePath: () => {} }, mongodb: { ObjectId },
      "@/lib/auth": { getCurrentUser: async () => ({ id: mine.toString(), team: "seo", role: "worker" }) },
      "@/lib/db": {
        chatMessagesCollection: async () => ({
          findOne: async () => ({
            _id: msgId, team: "seo", sender_id: senderId, text: "old text", created_at: createdAt, deleted_at: null,
          }),
          updateOne: async (filter, update) => { updated = update.$set; },
        }),
        profilesCollection: async () => ({ find: () => ({ toArray: async () => [{ _id: realId, name: "Vignesh" }] }) }),
      },
    });
    return { api, getUpdated: () => updated };
  }

  {
    const { api, getUpdated } = makeApi({ senderId: other, createdAt: new Date() });
    const result = await api.editMessage(msgId.toString(), "new text");
    assert.ok(result.error, "only the sender can edit");
    assert.equal(getUpdated(), null);
  }
  {
    const old = new Date(Date.now() - 16 * 60 * 1000);
    const { api, getUpdated } = makeApi({ senderId: mine, createdAt: old });
    const result = await api.editMessage(msgId.toString(), "new text");
    assert.ok(result.error, "editing past 15 minutes is refused");
    assert.equal(getUpdated(), null);
  }
  {
    const { api, getUpdated } = makeApi({ senderId: mine, createdAt: new Date() });
    const result = await api.editMessage(msgId.toString(), "Hey @Vignesh, updated");
    assert.ok(result.success);
    assert.equal(getUpdated().text, "Hey @Vignesh, updated");
    assert.deepEqual(Array.from(getUpdated().mention_ids, String), [realId.toString()]);
  }
});

test("deleteMessage requires ownership, clears content, and is idempotent", async () => {
  const msgId = new ObjectId();
  function makeApi({ senderId, deletedAt }) {
    let updated = null;
    let updateCalls = 0;
    const api = load("src/app/actions/chat.ts", {
      "next/cache": { revalidatePath: () => {} }, mongodb: { ObjectId },
      "@/lib/auth": { getCurrentUser: async () => ({ id: mine.toString(), team: "seo", role: "worker" }) },
      "@/lib/db": {
        chatMessagesCollection: async () => ({
          findOne: async () => ({
            _id: msgId, team: "seo", sender_id: senderId, text: "secret", mention_ids: [], deleted_at: deletedAt,
          }),
          updateOne: async (filter, update) => { updated = update.$set; updateCalls++; },
        }),
      },
    });
    return { api, getUpdated: () => updated, getUpdateCalls: () => updateCalls };
  }

  {
    const { api, getUpdateCalls } = makeApi({ senderId: other, deletedAt: null });
    const result = await api.deleteMessage(msgId.toString());
    assert.ok(result.error, "only the sender can delete");
    assert.equal(getUpdateCalls(), 0);
  }
  {
    const { api, getUpdated, getUpdateCalls } = makeApi({ senderId: mine, deletedAt: null });
    const result = await api.deleteMessage(msgId.toString());
    assert.ok(result.success);
    assert.equal(getUpdateCalls(), 1);
    assert.equal(getUpdated().text, "");
    assert.equal(getUpdated().mention_ids.length, 0);
    assert.ok(getUpdated().deleted_at instanceof Date);
  }
  {
    const { api, getUpdateCalls } = makeApi({ senderId: mine, deletedAt: new Date() });
    const result = await api.deleteMessage(msgId.toString());
    assert.ok(result.success, "deleting an already-deleted message is a no-op success");
    assert.equal(getUpdateCalls(), 0);
  }
});

test("deleteGroup is restricted to the group's creator or an Owner/Manager", async () => {
  const groupId = new ObjectId();
  function makeApi(role) {
    let deletedConvo = false;
    let deletedMessages = false;
    const api = load("src/app/actions/chat.ts", {
      "next/cache": { revalidatePath: () => {} }, mongodb: { ObjectId },
      "@/lib/auth": { getCurrentUser: async () => ({ id: mine.toString(), team: "seo", role }) },
      "@/lib/db": {
        chatConversationsCollection: async () => ({
          findOne: async () => ({ _id: groupId, team: "seo", kind: "group", created_by: other }),
          deleteOne: async () => { deletedConvo = true; },
        }),
        chatMessagesCollection: async () => ({ deleteMany: async () => { deletedMessages = true; } }),
        chatReadsCollection: async () => ({ deleteMany: async () => {} }),
      },
    });
    return { api, wasDeleted: () => deletedConvo && deletedMessages };
  }

  const { api: workerApi, wasDeleted: workerDeleted } = makeApi("worker");
  const refused = await workerApi.deleteGroup(groupId.toString());
  assert.ok(refused.error);
  assert.equal(workerDeleted(), false);

  const { api: managerApi, wasDeleted: managerDeleted } = makeApi("owner_manager");
  const allowed = await managerApi.deleteGroup(groupId.toString());
  assert.ok(allowed.success);
  assert.ok(managerDeleted());
});

test("getConversations reports unread counts per conversation and for the team channel", async () => {
  const convoId = new ObjectId();
  const api = load("src/app/actions/chat.ts", {
    "next/cache": { revalidatePath: () => {} }, mongodb: { ObjectId },
    "@/lib/auth": { getCurrentUser: async () => ({ id: mine.toString(), team: "seo", role: "worker" }) },
    "@/lib/db": {
      chatConversationsCollection: async () => ({
        find: () => ({
          toArray: async () => [{ _id: convoId }],
          sort: () => ({ toArray: async () => [{ _id: convoId, kind: "dm" }] }),
        }),
      }),
      chatConversationToJSON: (doc, unread) => ({ id: doc._id.toString(), unread_count: unread }),
      chatReadsCollection: async () => ({ find: () => ({ toArray: async () => [] }) }),
      chatMessagesCollection: async () => {
        const all = [
          { team: "seo", conversation_id: "team", created_at: new Date(1) },
          { team: "seo", conversation_id: "team", created_at: new Date(2) },
          { team: "seo", conversation_id: convoId, created_at: new Date(1) },
          { team: "seo", conversation_id: convoId, created_at: new Date(2) },
          { team: "seo", conversation_id: convoId, created_at: new Date(3) },
        ];
        const matches = (doc, filter) => Object.entries(filter).every(([k, v]) => {
          if (v && typeof v === "object" && !(v instanceof ObjectId) && !(v instanceof Date)) {
            if ("$ne" in v) return String(doc[k]) !== String(v.$ne);
            if ("$gt" in v) return doc[k] > v.$gt;
            if ("$in" in v) return v.$in.some((x) => String(x) === String(doc[k]));
            return true;
          }
          return String(doc[k]) === String(v);
        });
        return {
          find: () => ({ toArray: async () => all }),
          countDocuments: async (filter) => all.filter((d) => matches(d, filter)).length,
        };
      },
    },
  });

  const result = await api.getConversations();
  assert.equal(result.teamUnreadCount, 2);
  assert.equal(result.conversations[0].unread_count, 3);
});

test("check-in is once per day, check-out needs a check-in, and admins are refused", async () => {
  function makeApi(role, existing) {
    const calls = { upserts: 0, checkouts: 0 };
    const api = load("src/app/actions/attendance.ts", {
      "next/cache": { revalidatePath: () => {} }, mongodb: { ObjectId },
      "@/lib/auth": { getCurrentUser: async () => (role ? { id: mine.toString(), team: "seo", role } : null) },
      "@/lib/db": { attendanceCollection: async () => ({
        updateOne: async (filter, update, options) => {
          if (options && options.upsert) calls.upserts++; else calls.checkouts++;
          assert.equal(filter.date, new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()));
        },
        findOne: async () => existing,
      }) },
    });
    return { api, calls };
  }
  const row = { check_in: new Date(), check_out: null };
  for (const role of [null, "admin"]) {
    const { api, calls } = makeApi(role, null);
    assert.ok((await api.checkIn()).error);
    assert.ok((await api.checkOut()).error);
    assert.equal(calls.upserts + calls.checkouts, 0);
  }
  const first = makeApi("worker", row);
  assert.ok((await first.api.checkIn()).success);
  assert.equal(first.calls.upserts, 1);

  const noCheckIn = makeApi("worker", null);
  assert.ok((await noCheckIn.api.checkOut()).error, "must check in before checking out");
  assert.equal(noCheckIn.calls.checkouts, 0);

  const done = makeApi("worker", { ...row, check_out: new Date() });
  assert.ok((await done.api.checkOut()).error, "only one check-out per day");

  const ok = makeApi("tl", row);
  assert.ok((await ok.api.checkOut()).success);
  assert.equal(ok.calls.checkouts, 1);
});

test("ranking periods start at IST midnight: Monday, the 1st, and Jan 1", () => {
  const { istPeriodStart } = load("src/lib/attendance.ts", {});
  // Fri 2026-12-04 20:00 UTC is already Sat 2026-12-05 01:30 IST.
  const now = Date.parse("2026-12-04T20:00:00Z");
  assert.equal(new Date(istPeriodStart("week", now)).toISOString(), "2026-11-29T18:30:00.000Z"); // Mon 11-30 00:00 IST
  assert.equal(new Date(istPeriodStart("month", now)).toISOString(), "2026-11-30T18:30:00.000Z"); // 12-01 00:00 IST
  assert.equal(new Date(istPeriodStart("year", now)).toISOString(), "2025-12-31T18:30:00.000Z"); // 01-01 00:00 IST
});

test("employees can assign to peers but never up to a Team Lead or Manager", async () => {
  const peer = new ObjectId(), lead = new ObjectId();
  const roleById = { [peer]: "worker", [lead]: "tl" };
  let inserted = 0;
  const api = load("src/app/actions/tasks.ts", {
    "next/cache": { revalidatePath: () => {} }, mongodb: { ObjectId },
    "@/lib/auth": { getCurrentUser: async () => ({ id: mine.toString(), team: "seo", role: "worker", can_assign_others: true }) },
    "@/lib/db": {
      profilesCollection: async () => ({ findOne: async f => ({ _id: f._id, team: "seo", role: roleById[f._id] }) }),
      tasksCollection: async () => ({ insertOne: async () => { inserted++; return { insertedId: new ObjectId() }; } }),
    },
  });
  const form = id => { const f = new FormData(); f.set("title", "Task"); f.set("assigned_to", id.toString()); return f; };
  assert.ok((await api.createTask(form(lead))).error);
  assert.equal(inserted, 0);
  assert.ok((await api.createTask(form(peer))).success);
  assert.equal(inserted, 1);
});

test("AI insights compute overdue, stale, blockers, priorities and workload from real rows", () => {
  const { computeInsights, rangeForPreset } = load("src/lib/ai-insights.ts", {});
  const a = mine.toString(), b = other.toString();
  const people = [{ id: a, name: "Asha" }, { id: b, name: "Bala" }];
  const base = { team: "seo", assigned_by: a, is_self_assigned: false, priority: "medium", estimated_minutes: 60, completion_links: [], completion_note: null, description: null, labels: [], checklist: [], dependencies: [], recurring: null };
  const tasks = [
    { ...base, id: "t1", title: "Overdue fix", assigned_to: a, status: "in_progress", priority: "urgent", due_date: "2026-12-01", created_at: "2026-11-20T00:00:00+05:30", updated_at: "2026-12-05T09:00:00+05:30", completed_at: null },
    { ...base, id: "t2", title: "Stale research", assigned_to: a, status: "in_progress", due_date: null, created_at: "2026-11-01T00:00:00+05:30", updated_at: "2026-11-02T00:00:00+05:30", completed_at: null },
    { ...base, id: "t3", title: "Shipped audit", assigned_to: b, status: "done", due_date: "2026-12-04", created_at: "2026-12-01T00:00:00+05:30", updated_at: "2026-12-04T00:00:00+05:30", completed_at: "2026-12-04T12:00:00+05:30" },
    { ...base, id: "t4", title: "Blocked follow-up", assigned_to: b, status: "todo", priority: "high", due_date: "2026-12-06", dependencies: ["t1"], created_at: "2026-12-02T00:00:00+05:30", updated_at: "2026-12-02T00:00:00+05:30", completed_at: null },
    { ...base, id: "t5", title: "Second completion", assigned_to: b, status: "done", due_date: "2026-12-03", created_at: "2026-11-30T00:00:00+05:30", updated_at: "2026-12-03T00:00:00+05:30", completed_at: "2026-12-03T12:00:00+05:30" },
    { ...base, id: "t6", title: "Third completion", assigned_to: a, status: "done", due_date: "2026-12-02", created_at: "2026-11-28T00:00:00+05:30", updated_at: "2026-12-02T00:00:00+05:30", completed_at: "2026-12-02T12:00:00+05:30" },
  ];
  const now = new Date("2026-12-05T10:00:00+05:30");
  const insights = computeInsights(tasks, people, rangeForPreset("week", now), now);
  assert.deepEqual(insights.overdue.map((t) => t.id), ["t1"]);
  assert.deepEqual(insights.staleInProgress.map((t) => t.id), ["t2"]);
  assert.equal(insights.completedInRange, 3);
  assert.equal(insights.priorities[0].task.id, "t1");
  assert.ok(insights.blockers.some((b2) => b2.task.id === "t4" && b2.kind === "dependency"));
  assert.equal(insights.workload.find((w) => w.profileId === a).active, 2);
  assert.ok(insights.averageCompletionMs !== null && insights.averageCompletionMs > 0);
  assert.equal(insights.completionTrend14d.length, 14);
});

test("AI task draft parser extracts priority, weekday due date, estimate and specialist assignee", () => {
  const { parseTaskDraft, nextRecurringDue } = load("src/lib/ai-insights.ts", {});
  const meId = mine.toString();
  const roster = [
    { id: meId, name: "Me", job_title: "SEO Specialist", role: "worker" },
    { id: other.toString(), name: "Dev Dude", job_title: "Web Developer", role: "worker" },
  ];
  const now = new Date("2026-12-02T10:00:00+05:30"); // Wednesday IST
  const draft = parseTaskDraft(
    "Optimize the homepage speed before Friday. Assign it to the web developer with high priority, about 2 hours.",
    roster, meId, now
  );
  assert.ok(draft.title.includes("Optimize the homepage speed"), draft.title);
  assert.equal(draft.priority, "high");
  assert.equal(draft.assigneeId, other.toString());
  assert.ok(draft.dueDate.startsWith("2026-12-04"), draft.dueDate); // Friday
  assert.equal(draft.estimatedMinutes, 120);
  assert.equal(nextRecurringDue("2026-12-05T17:00", "weekly").slice(0, 10), "2026-12-12");
  assert.equal(nextRecurringDue(null, "daily"), null);
});
