// Each decision is about one answer claim and the supplied reference only.
const scoped = /\b(if|unless|except|provided|when|whenever|only|either|neither|or|because|although|during|until|before|after|while|who|whose|which|that|says?|states?|claims?)\b/i;
const predicate = /\b(?:is|are|was|were|can|cannot|may|must|will|has|have|lasts?|costs?|offers?|sends?|includes?|appl(?:y|ies)|requires?|allows?|accepts?|covers?|opens?|closes?)\b/i;

function statements(text) {
  const result = [];
  for (const [index, line] of text.split(/\r?\n/).entries()) {
    // Keep decimals and common abbreviations intact. A line is one policy paragraph.
    const clean = line.trim().replace(/^(?:[-*•]|\d+[.)])\s+/, "");
    const sentences = clean.match(/(?:\b(?:e\.g|i\.e|Mr|Ms|Mrs|Dr|vs|etc)\.|[.!?](?=\S)|[^.!?])+[.!?]*/gi) ?? [];
    for (const sentence of sentences.map(s => s.trim()).filter(Boolean)) {
      const bare = sentence.replace(/[.!?]+$/, "");
      if (!bare || sentence.endsWith("?")) continue;
      const clauses = splitClauses(bare);
      for (const claim of clauses) result.push({ claim, quote: sentence, line: index + 1 });
    }
  }
  return result;
}

function splitClauses(sentence) {
  // Conditions and attribution may govern BOTH sides. Keep their scope intact.
  if (scoped.test(sentence) || /["“”():]/.test(sentence)) return [sentence];
  const parts = sentence.split(/(\s*(?:;|,?\s+\b(?:and|but)\b)\s+)/i);
  const clauses = [];
  let current = parts[0];
  // Keep lists and shared-subject verbs verbatim. Only split self-contained clauses.
  for (let i = 1; i < parts.length; i += 2) {
    const next = parts[i + 1];
    if (predicate.test(current) && next.search(predicate) > 0) {
      clauses.push(current.trim());
      current = next;
    } else {
      current += parts[i] + next;
    }
  }
  return [...clauses, current.trim()];
}

const numberWords = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen"];
const writtenQuantity = new RegExp(`\\b(${numberWords.join("|")}) (?=(?:business |calendar )?(?:minutes?|hours?|days?|weeks?)\\b)`, "g");

function normalize(text) {
  return text.toLowerCase().replace(/\s+/g, " ").trim().replace(/[’‘]/g, "'")
    .replace(/\b(is|are|was|were)n't\b/g, "$1 not")
    .replace(/\bcan't\b|\bcan not\b/g, "cannot")
    .replace(/\bpermitted to\b/g, "allowed to")
    .replace(/\bat no cost\b/g, "free of charge")
    .replace(/^the (?:loan|lending) period is\b/, "loans last")
    .replace(writtenQuantity, (_, word) => numberWords.indexOf(word) + " ")
    .replace(/^(loans last )(\d+) weeks?$/, (_, prefix, weeks) => prefix + Number(weeks) * 7 + " days");
}

function opposite(key) {
  if (scoped.test(key)) return null;
  const match = /^(.+?) (is|are|was|were|can|cannot)( not)? (.+)$/.exec(key);
  if (!match) return null;
  const [, subject, verb, negation, tail] = match;
  // Two different members of a group can have opposite properties.
  if (/\b(?:some|many|several|few|most|one|a|an|at least)\b/.test(subject)) return null;
  // Restrict polarity flips to simple predicates, avoiding embedded or coordinated claims.
  if (predicate.test(subject) || /\b(and|but)\b|[,;:]/.test(key) || predicate.test(tail)) return null;
  const inverse = verb === "can" ? "cannot" : verb === "cannot" ? "can" : verb + (negation ? "" : " not");
  return `${subject} ${inverse} ${tail}`;
}

function exactQuantity(key) {
  // Different values contradict only for a single, explicitly fixed policy term.
  const match = /^(loans last |the [\w -]+ (?:period|window|duration|limit) is )(\d+(?:\.\d+)?) (days?|weeks?|hours?|minutes?|items?)$/.exec(key);
  if (!match) return null;
  return { term: match[1] + match[3].replace(/s$/, ""), value: Number(match[2]) };
}

/** Return ordered claim verdicts with exact source quotations and one-based line numbers. */
function check(reference, answer) {
  for (const [name, input] of Object.entries({ reference, answer })) {
    if (typeof input !== "string" || !input.trim()) throw new TypeError(`Enter non-empty ${name} text.`);
  }
  const entries = statements(reference).map(entry => {
    const key = normalize(entry.claim);
    return { ...entry, key, quantity: exactQuantity(key) };
  });
  const claims = statements(answer);
  if (!entries.length || !claims.length) throw new TypeError("Enter a statement in both inputs.");
  return claims.map(({ claim }) => {
    const key = normalize(claim);
    const inverse = opposite(key);
    const quantity = exactQuantity(key);
    const supports = entries.filter(e => e.key === key);
    const disputes = entries.filter(e => e.key === inverse || (quantity && e.quantity &&
      quantity.term === e.quantity.term && quantity.value !== e.quantity.value));
    const evidence = [...new Map([...supports, ...disputes].map(e =>
      [JSON.stringify([e.line, e.quote]), { line: e.line, quote: e.quote }])).values()];
    if (supports.length && disputes.length) return { claim, verdict: "conflicting", evidence };
    if (supports.length) return { claim, verdict: "supported", evidence };
    if (disputes.length) return { claim, verdict: "contradicted", evidence };
    return { claim, verdict: "unsupported", evidence };
  });
}

if (typeof module !== "undefined") module.exports = { check };
