const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync, spawnSync } = require("node:child_process");
const { mkdtempSync, writeFileSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { check } = require("./checker.js");
const { examples } = require("./examples.js");

const expected = {
  supported: ["supported", "supported"],
  unsupported: ["unsupported"],
  mixed: ["supported", "unsupported"],
  contradicted: ["contradicted"],
  condition: ["unsupported"]
};
for (const [name, example] of Object.entries(examples)) {
  test("example / " + name, () => {
    const rows = check(example.reference, example.answer);
    assert.deepEqual(rows.map(row => row.verdict), expected[name]);
    for (const row of rows) {
      assert.equal(row.evidence.length > 0, row.verdict !== "unsupported");
      for (const { line, quote } of row.evidence) assert.ok(example.reference.split("\n")[line - 1].includes(quote));
    }
  });
}

test("mixed answer retains the invented claim without attaching unrelated evidence", () => {
  assert.deepEqual(check(examples.mixed.reference, examples.mixed.answer), [
    { claim: "Members can renew a loan online", verdict: "supported",
      evidence: [{ line: 2, quote: "Members can renew a loan online." }] },
    { claim: "the library sends a text reminder", verdict: "unsupported", evidence: [] }
  ]);
});

test("negation reverses a simple statement in either direction", () => {
  assert.equal(check("Pickup is free.", "Pickup isn't free.")[0].verdict, "contradicted");
  assert.equal(check("Guests cannot transfer passes.", "Guests can transfer passes.")[0].verdict, "contradicted");
});

test("word order, modality and units affect meaning", () => {
  for (const [reference, answer] of [
    ["A mentor can contact a learner.", "A learner can contact a mentor."],
    ["Staff may issue a refund.", "Staff must issue a refund."],
    ["The return window is 14 business days.", "The return window is 14 days."],
    ["The return window is up to 14 days.", "The return window is 7 days."]
  ]) assert.equal(check(reference, answer)[0].verdict, "unsupported");
});

test("a fixed deadline mismatch cannot borrow a matching number from another rule", () => {
  const rows = check("The return window is 14 days. The exchange window is 30 days.", "The return window is 30 days.");
  assert.equal(rows[0].verdict, "contradicted");
  assert.deepEqual(rows[0].evidence, [{ line: 1, quote: "The return window is 14 days." }]);
});

test("source disagreements return both passages", () => {
  const rows = check("Delivery is free.\nDelivery is not free.", "Delivery is free.");
  assert.equal(rows[0].verdict, "conflicting");
  assert.deepEqual(rows[0].evidence.map(e => e.line), [1, 2]);
});

test("opposing statements about some group members may both be true", () => {
  const rows = check("Some rooms are free.", "Some rooms are not free.");
  assert.equal(rows[0].verdict, "unsupported");
});

test("conditions, alternatives and attributed speech stay in scope", () => {
  for (const ref of [
    "If the trip is delayed, meals are free and lodging is free.",
    "Meals are free or lodging is free.",
    "Meals are free and lodging is free during the outage.",
    "The guest says meals are free and lodging is free."
  ]) assert.equal(check(ref, "Lodging is free.")[0].verdict, "unsupported");
});

test("a supported clause can cite the full compound source sentence", () => {
  const quote = "Vans are available and drivers are insured.";
  assert.deepEqual(check(quote, "Drivers are insured."), [
    { claim: "Drivers are insured", verdict: "supported", evidence: [{ line: 1, quote }] }
  ]);
});

test("line numbers survive bullets, abbreviations, decimals and blank lines", () => {
  const quote = "Dr. Lane is permitted to book a 2.5 hour session.";
  const rows = check("Staff policy\r\n\r\n- " + quote, "Dr. Lane is allowed to book a 2.5 hour session.");
  assert.deepEqual(rows[0].evidence, [{ line: 3, quote }]);
});

test("questions cannot support assertions", () => {
  assert.equal(check("Pickup is free?\nDelivery is available.", "Pickup is free.")[0].verdict, "unsupported");
});

test("empty input reports which text is missing", () => {
  assert.throws(() => check("  ", "hello"), /reference/i);
  assert.throws(() => check("hello", ""), /answer/i);
});

test("the CLI accepts files with spaces and prints machine-readable JSON", t => {
  const dir = mkdtempSync(join(tmpdir(), "grounding-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const policy = join(dir, "reference policy.txt");
  const answer = join(dir, "answer.txt");
  writeFileSync(policy, "Renewal is free.");
  writeFileSync(answer, "Renewal is free. Delivery is free.");
  const output = execFileSync(process.execPath, [join(__dirname, "cli.js"), policy, answer], { encoding: "utf8" });
  assert.deepEqual(JSON.parse(output).map(row => row.verdict), ["supported", "unsupported"]);
});

test("the CLI returns an error for an unknown example", () => {
  const result = spawnSync(process.execPath, [join(__dirname, "cli.js"), "--example", "missing"], { encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Unknown example/);
});
