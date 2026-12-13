// Fictional policies, written for this exercise. Each starts with its own line 1.
const lendingPolicy = [
  "The loan period is 14 days.",
  "Members can renew a loan online.",
  "Renewal is free of charge.",
  "Power tools are available only to adult members."
].join("\n");

const examples = {
  supported: {
    title: "Supported answer",
    reference: lendingPolicy,
    answer: "Loans last two weeks, and renewal is at no cost."
  },
  unsupported: {
    title: "Unmentioned benefit",
    reference: lendingPolicy,
    answer: "The library delivers tools to your home."
  },
  mixed: {
    title: "Mixed answer",
    reference: lendingPolicy,
    answer: "Members can renew a loan online, but the library sends a text reminder."
  },
  contradicted: {
    title: "Incorrect deadline",
    reference: lendingPolicy,
    answer: "The loan period is 30 days."
  },
  condition: {
    title: "Missing condition",
    reference: "Guests can cancel a workshop booking if the instructor is absent.",
    answer: "Guests can cancel a workshop booking."
  }
};

if (typeof module !== "undefined") module.exports = { examples };
