(() => {
  const byId = id => document.getElementById(id);
  const picker = byId("example");
  const referenceInput = byId("reference");
  const answerInput = byId("answer");
  const results = byId("results");
  const summary = byId("summary");
  const labels = { supported: "Supported", unsupported: "Unsupported", contradicted: "Contradicted", conflicting: "Conflicting reference" };

  function element(tag, text, className = "") {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = className;
    return node;
  }

  function render() {
    results.replaceChildren();
    try {
      const rows = check(referenceInput.value, answerInput.value);
      summary.textContent = `${rows.length} claim${rows.length === 1 ? "" : "s"} checked.`;
      for (const { claim, verdict, evidence } of rows) {
        const card = element("li", "", verdict);
        card.append(element("span", labels[verdict], "label"), element("strong", claim));
        for (const { line, quote } of evidence) card.append(element("p", `Line ${line} · “${quote}”`));
        if (!evidence.length) card.append(element("p", "The checker found no matching statement in the policy."));
        results.append(card);
      }
    } catch (error) {
      summary.textContent = error.message;
    }
    byId("results-title").focus();
  }

  function clearVerdicts() {
    results.replaceChildren();
    summary.textContent = "Select Check answer to see the verdicts.";
  }
  function loadExample() {
    const { reference, answer } = examples[picker.value];
    referenceInput.value = reference;
    answerInput.value = answer;
    clearVerdicts();
  }
  for (const [key, example] of Object.entries(examples)) picker.add(new Option(example.title, key));
  const custom = new Option("Custom text", "custom");
  custom.disabled = true;
  picker.add(custom);
  picker.value = "mixed";
  picker.addEventListener("change", loadExample);
  for (const input of [referenceInput, answerInput]) input.addEventListener("input", () => {
    picker.value = "custom";
    clearVerdicts();
  });
  byId("check-answer").addEventListener("click", render);
  loadExample();
  byId("interactive").hidden = false;
  byId("preview-help").hidden = true;
})();
