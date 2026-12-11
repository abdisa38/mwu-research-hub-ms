import assert from "node:assert/strict";
import test from "node:test";
import { canSee, computingCollegeId, previewUser } from "../src/model.ts";
import {
  changeAccess,
  changeFollowUps,
  collegeProjects,
  resolvePreviewUser,
  stageTotals,
} from "../src/governance.ts";

const admin = previewUser("admin");
const dean = previewUser("dean");
const student = previewUser("student");
const empty = { profiles: [], activity: [] };
const email = "student@example.test";
const create = {
  type: "create",
  name: "Test Student",
  email: "Student@Example.Test ",
  role: "student",
};
const project = {
  id: "test-project",
  title: "Project used by a test",
  summary: "Private draft",
  student: email,
  studentName: "Private student",
  supervisor: "staff@example.test",
  collegeId: computingCollegeId,
  status: "submitted",
  history: [],
  evaluation: { scores: [20], feedback: "Private feedback." },
};

test("admin access profile changes affect preview sign-in and are recorded in the log", () => {
  const directory = changeAccess(empty, create, admin);
  assert.equal(directory.profiles[0].email, email);
  assert.equal(resolvePreviewUser("student", email, directory).name, create.name);
  assert.throws(() => changeAccess(directory, create, admin), /already uses/);
  assert.throws(() => changeAccess(empty, create, dean), /administrator/);
  assert.throws(
    () => changeAccess(empty, { ...create, email: admin.email }, admin),
    /cannot be managed/,
  );
  assert.throws(() => resolvePreviewUser("supervisor", email, directory), /assigned/);
  const changed = changeAccess(directory, { ...create, type: "edit", role: "supervisor" }, admin);
  assert.equal(resolvePreviewUser("supervisor", email, changed).role, "supervisor");
  const suspended = changeAccess(changed, { type: "status", email, status: "suspended" }, admin);
  assert.throws(() => resolvePreviewUser("supervisor", email, suspended), /suspended/);
  const restored = changeAccess(suspended, { type: "status", email, status: "active" }, admin);
  assert.equal(resolvePreviewUser("supervisor", email, restored).role, "supervisor");
  assert.deepEqual(
    restored.activity.map(({ label }) => label),
    ["Access restored", "Access suspended", "Access profile updated", "Access profile added"],
  );
});

test("Dean sees only a reduced projection of submitted Computing projects", () => {
  const own = collegeProjects(
    [
      project,
      { ...project, id: "external", collegeId: "other" },
      { ...project, id: "draft", status: "draft" },
      { ...project, id: "unknown", collegeId: undefined },
    ],
    dean,
  );
  assert.deepEqual(own, [
    {
      id: project.id,
      title: project.title,
      status: "submitted",
      assigned: false,
      defense: undefined,
    },
  ]);
  assert.equal(canSee(project, dean), false);
  assert.equal(canSee(project, admin), false);
  assert.equal(stageTotals(own).find(({ stage }) => stage === "submitted").total, 1);
  assert.deepEqual(collegeProjects([project], student), []);
  assert.deepEqual(collegeProjects([project], { ...dean, collegeId: "other" }), []);
});

test("Dean can record, resolve and reopen a follow-up only within their scope", () => {
  const projects = collegeProjects([project], dean);
  const action = {
    type: "add",
    projectId: project.id,
    priority: "routine",
    note: "Confirm the review timeline.",
  };
  assert.throws(() => changeFollowUps([], projects, action, student), /cannot manage/);
  assert.throws(
    () => changeFollowUps([], projects, { ...action, projectId: "external" }, dean),
    /submitted project/,
  );
  const items = changeFollowUps([], projects, action, dean);
  assert.equal(items[0].status, "open");
  const resolved = changeFollowUps(
    items,
    projects,
    { type: "status", id: items[0].id, status: "resolved" },
    dean,
  );
  assert.equal(resolved[0].status, "resolved");
  assert.equal(
    changeFollowUps(
      resolved,
      projects,
      { type: "status", id: items[0].id, status: "open" },
      dean,
    )[0].status,
    "open",
  );
});
