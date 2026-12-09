import { patternKeyChoices } from "../ast/pattern-key-choices.js";

export function restIndexChoices(member) {
  const keys = patternKeyChoices(member);
  return keys?.every((key) => Number.isSafeInteger(key) && key >= 0) ? keys : undefined;
}
