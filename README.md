# Grounded or not?

A small, offline checker for support answers. Give it a policy and an answer. It returns one verdict per claim it can separate, in answer order, with the source line and quotation when it finds evidence.

## Try it

Open `index.html` in a browser for the interactive demo. Pick an example, edit either text and select **Check answer**. Everything runs on your device.

With Node.js 20 or newer, run the built-in mixed example in the project folder. There are no packages to install.

```sh
node cli.js
```

The answer says “Members can renew a loan online, but the library sends a text reminder.” The first claim is **supported** by line 2. The reminder is **unsupported** and has an empty evidence list.

| Task | Command |
| --- | --- |
| Check two UTF-8 text files and print JSON | `node cli.js reference.txt answer.txt` |
| Try a wrong deadline | `node cli.js --example contradicted` |
| List the examples | `node cli.js --help` |
| Run the test suite | `node --test` |

JavaScript callers can use `const { check } = require("./checker.js")` and call `check(reference, answer)` directly.

## How a verdict is made

1. Split both texts into statements, keeping the reference line numbers and original wording. Split a compound statement when both sides have a recognizable subject and predicate. Keep conditions and alternatives together. Questions ending in a question mark are skipped.
2. Compare complete clauses after a few narrow rewrites. The checker handles capitalization, common contractions and selected equivalents such as “permitted to” and “allowed to.” For a loan period, it also understands that two weeks is 14 days.
3. Check for an explicit polarity reversal or a different value for the same fixed policy term. Matching a number elsewhere in the policy gives no credit. Return the original quotations for inspection.

| Verdict | Interpretation |
| --- | --- |
| Supported | A reference clause matches under the comparison rules. |
| Contradicted | A reference clause directly reverses a recognized predicate or gives a different fixed value. |
| Unsupported | The checker found insufficient evidence. The answer might still be true. |
| Conflicting | The reference both supports and contradicts the claim. The result includes evidence from both sides. |

## Examples and tests

`examples.js` contains five fictional cases. Three cover a fully supported answer, an invented benefit, and a supported action paired with an invented reminder. Two more cover an incorrect loan period and an omitted cancellation condition. The demo and CLI use the same cases and checker.

`checker.test.js` checks the verdicts, evidence and CLI. It also checks mistakes that simple keyword overlap would miss, including swapped actors, different units, and a policy that disagrees with itself.

## Where it gets things wrong

Given “Members can renew a loan online,” the checker marks “Borrowers can extend a loan through the website” **unsupported**. A reader can recognize a plausible paraphrase, but the checker has no rule for it. It also treats coordinated verbs with an implicit subject as a single claim and reads each policy line independently. A heading such as “For premium members only” can qualify a later line in ways it misses.

With more time, I would address that last case first. I would carry section headings into each evidence comparison and add paired tests showing that a benefit restricted to premium members cannot support a promise to every customer.
