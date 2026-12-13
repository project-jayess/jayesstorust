import { length, mutable, pop, push } from "jayess:array";

function emptyChoices() {
  const choices = mutable([""]);
  pop(choices);
  return choices;
}

export const unknownTextChoices = emptyChoices();

export function textAliases() {
  const aliases = mutable([{ target: "", choices: unknownTextChoices }]);
  pop(aliases);
  return aliases;
}

export const emptyTextAliases = textAliases();

export function aliasTextChoices(aliases, target) {
  for (const alias of aliases) {
    if (alias.target === target) { return alias.choices; }
  }
  return unknownTextChoices;
}

function includesChoice(choices, key) {
  for (const choice of choices) {
    if (choice === key) { return true; }
  }
  return false;
}

export function mergeTextChoices(yes, no) {
  if (length(yes) === 0 || length(no) === 0) { return unknownTextChoices; }
  const choices = emptyChoices();
  for (const options of [yes, no]) {
    for (const option of options) {
      if (!includesChoice(choices, option)) { push(choices, option); }
    }
  }
  return choices;
}

export function logicalTextChoices(operator, left, right) {
  if (operator === "??") { return left.valueKind === "null" ? right.choices : left.choices; }
  if (operator !== "&&" && operator !== "||") { return unknownTextChoices; }
  const choices = emptyChoices();
  for (const option of left.choices) {
    const takeRight = operator === "&&" ? option !== "" : option === "";
    if (!takeRight) {
      if (!includesChoice(choices, option)) { push(choices, option); }
    } else {
      if (length(right.choices) === 0) { return unknownTextChoices; }
      for (const fallback of right.choices) {
        if (!includesChoice(choices, fallback)) { push(choices, fallback); }
      }
    }
  }
  return choices;
}
