import { splitGeneratorControlValue } from "./generator-value-steps.js";

function switchBody(target, cases, fallback) {
  if (!cases.length) return fallback;
  return [{
    kind: "switch", discriminant: { ...target }, offset: cases[0].label.offset,
    cases: [...cases, { label: null, body: fallback }],
  }];
}

export function generatorCaseSelection(discriminant, cases, offset) {
  const target = { kind: "identifier", name: `#switch-${offset}`, offset };
  const save = { kind: "declaration", target, value: discriminant, offset, mutable: false };
  let fallback = cases.find(({ label }) => label === null).body;
  let literals = [];

  // A run of literals can use one ordinary switch. Its default reaches the next test.
  for (let index = cases.length - 1; index >= 0; index--) {
    const { label, body } = cases[index];
    if (!label) continue;
    if (label.kind !== "directYield") {
      literals.push(cases[index]);
      continue;
    }

    const remaining = switchBody(target, literals.reverse(), fallback);
    const steps = splitGeneratorControlValue(label, [], (resumed) => ({
      kind: "closure", parameters: [], offset: label.offset, delegate: true,
      body: switchBody(target, [{ label: resumed, body }], remaining),
    }));
    const value = { kind: "generator", steps, offset: label.offset };
    fallback = [{ kind: "return", value, offset: label.offset }];
    literals = [];
  }
  return [save, ...switchBody(target, literals.reverse(), fallback)];
}
