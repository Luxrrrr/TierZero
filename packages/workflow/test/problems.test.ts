import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { stepProblems } from "../dist/problems.js";
import type { Step } from "../dist/steps.js";

const step = (type: Step["type"], rest: Partial<Step> = {}): Step => ({ type, ...rest });

describe("what a list of steps cannot do", () => {
  test("a fresh message step on a join has no channel to post in", () => {
    const problems = stepProblems([step("message", { where: "here" })], "memberJoin");
    assert.equal(problems.length, 1);
    assert.match(problems[0]!, /^Step 1 .*no channel/);
  });

  test("the same step is fine where there is a channel, and in a command", () => {
    assert.deepEqual(stepProblems([step("message", { where: "here" })], "message"), []);
    assert.deepEqual(stepProblems([step("message", { where: "here" })], "command"), []);
  });

  test("a step that needs something it was not given", () => {
    assert.match(stepProblems([step("message", { where: "channel" })], "message")[0]!, /none is picked/);
    assert.match(stepProblems([step("role", {})], "memberJoin")[0]!, /no role picked/);
    assert.match(stepProblems([step("react", { emoji: "🎉" })], "memberJoin")[0]!, /no message to react to/);
    assert.match(stepProblems([step("voice", {})], "voice")[0]!, /no voice channel/);
    assert.match(stepProblems([step("run", {})], "ban")[0]!, /names no workflow/);
  });

  test("a member who has left or been banned cannot be changed or messaged", () => {
    assert.match(stepProblems([step("nickname")], "ban")[0]!, /left or been banned/);
    assert.match(stepProblems([step("message", { where: "dm" })], "memberLeave")[0]!, /left or been banned/);
  });

  test("a schedule has no member, no channel and no message", () => {
    const problems = stepProblems([step("timeout"), step("variable", { setName: "wins", setScope: "member" }), step("ifWords", { ifWords: ["hi"] }), step("endif")], "schedule");
    assert.equal(problems.length, 3);
    assert.deepEqual(stepProblems([step("variable", { setName: "wins", setScope: "server" })], "schedule"), []);
  });

  test("a Run step is checked against the workflows that are on", () => {
    const run = [step("run", { workflowName: "Welcome" })];
    assert.deepEqual(stepProblems(run, "memberJoin", ["Welcome"]), []);
    assert.match(stepProblems(run, "memberJoin", ["Other"])[0]!, /"Welcome"/);
    assert.deepEqual(stepProblems(run, "memberJoin"), []);
  });

  test("a wait with nothing after it, and words that are all blank", () => {
    assert.match(stepProblems([step("message", { where: "dm" }), step("wait")], "memberJoin")[0]!, /Step 2 waits at the end/);
    assert.match(stepProblems([step("ifWords", { ifWords: ["", "  "] }), step("endif")], "message")[0]!, /no words/);
  });

  test("an If that is not closed, and an Else or End if that has no If", () => {
    assert.match(stepProblems([step("ifChance", { ifChance: 50 }), step("message", { where: "dm" })], "memberJoin")[0]!, /never closed/);
    assert.match(stepProblems([step("endif")], "memberJoin")[0]!, /End if with no If/);
    assert.match(stepProblems([step("ifChance", { ifChance: 50 }), step("else"), step("else"), step("endif")], "memberJoin")[0]!, /second Else/);
  });

  test("a list that works has nothing to report", () => {
    const steps = [step("ifRole", { ifRole: "1" }), step("role", { role: "2" }), step("else"), step("message", { where: "dm" }), step("endif")];
    assert.deepEqual(stepProblems(steps, "memberJoin"), []);
  });
});
