import { join, mutable, pop, push } from "jayess:array";
import { ahead, expect, fail, name, peek } from "./cursor.js";

function labelList() {
  const labels = mutable([""]);
  pop(labels);
  return labels;
}

export const noLabels = labelList();

export function hasLabel(labels, spelling) {
  for (const label of labels) {
    if (label === spelling) { return true; }
  }
  return false;
}

function labeled(syntax) {
  return peek(syntax).kind === "word" && ahead(syntax, 1).text === ":";
}

export function readLabels(state) {
  const syntax = state.syntax;
  if (!labeled(syntax)) { return noLabels; }
  const labels = labelList();
  while (labeled(syntax)) {
    const label = name(syntax);
    if (hasLabel(labels, label)) { fail(syntax, join(["Duplicate label '", label, "'"], "")); }
    for (const target of state.targets) {
      if (hasLabel(target.names, label)) { fail(syntax, join(["Duplicate label '", label, "'"], "")); }
    }
    expect(syntax, ":");
    push(labels, label);
  }
  return labels;
}
