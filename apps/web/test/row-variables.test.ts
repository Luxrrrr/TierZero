import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { rowVariables, withRowVariables } from "../lib/row-variables.ts";

const OPTIONS = [{ path: "options.name", description: "What the member filled in", sample: "something" }];
const COUNTERS = [
  { path: "steps.setName", description: "A counter", sample: "3" },
  { path: "steps.testName", description: "A counter", sample: "3" },
];

const draft = {
  commands: [
    { options: [{ name: "what" }, { name: "" }, { name: "bad name" }], steps: [] },
    { options: [{ name: "other" }], steps: [] },
  ],
  workflows: [{ steps: [{ type: "variable", setName: "wins" }, { type: "ifVariable", testName: "wins" }, { type: "variable", setName: "losses" }] }],
};

describe("names made up in a row", () => {
  test("a command's options are found from a message inside that command", () => {
    assert.deepEqual(rowVariables(draft, "commands[0].message", OPTIONS).map((entry) => entry.name), ["what"]);
    assert.deepEqual(rowVariables(draft, "commands[1].steps[0].message", OPTIONS).map((entry) => entry.name), ["other"]);
  });

  test("counters are found through the steps, each once", () => {
    assert.deepEqual(rowVariables(draft, "workflows[0].steps[2].message", COUNTERS).map((entry) => entry.name), ["wins", "losses"]);
  });

  test("a row that is not there gives nothing", () => {
    assert.deepEqual(rowVariables(draft, "commands[7].message", OPTIONS), []);
  });

  test("the same list comes back while nothing changed", () => {
    const base = [{ name: "user", description: "", sample: "" }];
    const first = withRowVariables(base, OPTIONS, draft, "commands[0].message");
    const second = withRowVariables(base, OPTIONS, draft, "commands[0].message");
    assert.equal(first, second);
    assert.deepEqual(first.map((entry) => entry.name), ["user", "what"]);
    assert.equal(withRowVariables(base, OPTIONS, draft, "commands[9].message"), base);
  });
});
