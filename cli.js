#!/usr/bin/env node
const fs = require("node:fs");
const { check } = require("./checker.js");
const { examples } = require("./examples.js");

const usage = [
  "node cli.js                         Run the mixed example",
  "node cli.js --example NAME          Run a built-in example",
  "node cli.js REFERENCE.txt ANSWER.txt Check two UTF-8 text files",
  "Examples: " + Object.keys(examples).join(", ")
].join("\n");

function main(args) {
  if (args.length === 1 && args[0] === "--help") return console.log(usage);
  let reference, answer;
  if (args.length === 0 || (args.length === 2 && args[0] === "--example")) {
    const name = args[1] ?? "mixed";
    if (!Object.hasOwn(examples, name)) throw new Error("Unknown example.\n" + usage);
    ({ reference, answer } = examples[name]);
  } else if (args.length === 2 && args.every(arg => !arg.startsWith("--"))) {
    [reference, answer] = args.map(path => fs.readFileSync(path, "utf8"));
  } else {
    throw new Error(usage);
  }
  console.log(JSON.stringify(check(reference, answer), null, 2));
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
