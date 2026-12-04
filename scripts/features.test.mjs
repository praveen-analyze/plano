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
test("report service denies workers, admins and signed-out requests", async () => {
  for (const role of [null, "worker", "admin"]) {
    const api = load("src/app/actions/reports.ts", {
      "@/lib/auth": { getCurrentUser: async () => role ? { role } : null },
      "@/lib/db": {},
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
