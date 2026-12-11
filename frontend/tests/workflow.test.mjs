import assert from "node:assert/strict";
import test from "node:test";
import { canSee, changeProject, previewUser, rubric } from "../src/model.ts";

const student = previewUser("student");
const supervisor = previewUser("supervisor");
const coordinator = previewUser("coordinator");
const evaluator = previewUser("evaluator");
const doc = new File(["workflow test"], "proposal.pdf", { type: "application/pdf" });
const report = new File(["workflow test report"], "report.pdf", { type: "application/pdf" });
const draft = {
  type: "draft",
  title: "Workflow test",
  summary: "A controlled test of the project flow.",
  file: doc,
  submit: false,
};
const assign = { type: "assign", supervisor: supervisor.email, evaluator: evaluator.email };
const review = (decision) => ({ type: "review", decision, note: "A review note." });
const defense = { type: "schedule", date: "2030-04-01T07:00:00Z", room: "Test room" };
const evaluate = {
  type: "evaluate",
  feedback: "A completed rubric.",
  scores: rubric.map(({ max }) => max),
};

test("four roles can take a project from draft and revision to evaluation and archive", () => {
  let p = changeProject(undefined, draft, student);
  const id = p.id;
  assert.equal(p.status, "draft");
  p = changeProject(p, { ...draft, file: undefined, submit: true }, student);
  assert.equal(p.proposal.file, doc);
  p = changeProject(p, assign, coordinator);
  p = changeProject(p, review("revision"), supervisor);
  assert.equal(p.status, "revision");
  p = changeProject(p, { ...draft, submit: true }, student);
  p = changeProject(p, review("approved"), supervisor);
  p = changeProject(p, { type: "report", file: report }, student);
  p = changeProject(p, review("report-revision"), supervisor);
  assert.equal(p.status, "report-revision");
  p = changeProject(p, { type: "report", file: report }, student);
  p = changeProject(p, review("defense-ready"), supervisor);
  p = changeProject(p, defense, coordinator);
  assert.equal(p.status, "scheduled");
  assert.equal(p.defense.date, defense.date);
  p = changeProject(p, evaluate, evaluator);
  assert.equal(
    p.evaluation.scores.reduce((a, b) => a + b),
    100,
  );
  p = changeProject(p, { type: "archive" }, coordinator);
  assert.equal(p.status, "archived");
  assert.equal(p.id, id);
  assert.equal(p.history.length, 13);
  assert.equal(p.history.filter((event) => event.note).length, 4);
});

test("unassigned users cannot see a project or advance a stage", () => {
  const p = changeProject(undefined, { ...draft, submit: true }, student);
  assert.equal(canSee(p, supervisor), false);
  assert.equal(canSee(p, { ...student, email: "other@example.test" }), false);
  assert.throws(() => changeProject(p, review("approved"), supervisor), /not available/);
  assert.throws(() => changeProject(p, defense, coordinator), /current project stage/);
  assert.throws(() => changeProject(p, assign, student), /current project stage/);
  assert.throws(
    () => changeProject(p, { ...assign, evaluator: supervisor.email }, coordinator),
    /different people/,
  );
});

test("evaluation rejects scores outside the rubric and duplicates", () => {
  let p = changeProject(undefined, { ...draft, submit: true }, student);
  p = changeProject(p, assign, coordinator);
  p = changeProject(p, review("approved"), supervisor);
  p = changeProject(p, { type: "report", file: report }, student);
  p = changeProject(p, review("defense-ready"), supervisor);
  p = changeProject(p, defense, coordinator);
  assert.throws(
    () => changeProject(p, { ...evaluate, scores: [21, 0, 0, 0, 0] }, evaluator),
    /rubric/,
  );
  assert.throws(() => changeProject(p, { ...evaluate, scores: [20] }, evaluator), /rubric/);
  p = changeProject(p, evaluate, evaluator);
  assert.throws(() => changeProject(p, evaluate, evaluator), /current project stage/);
});
