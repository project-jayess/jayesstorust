import { get } from "jayess:array";
import { endsWith, indexOf, slice, split } from "jayess:string";
import { requireKnownKind } from "./value-kind.js";

export function checkArgumentKind(syntax, target, position, actual) {
  const types = target.types;
  const declared = position < 0 ? null : get(types.parameters, position);
  const expected = declared ?? types.rest;
  const optional = endsWith(expected, "?");
  if (optional && actual === "null") { return; }
  const required = optional ? slice(expected, 0, indexOf(expected, "?")) : expected;
  const known = endsWith(actual, "?") ? slice(actual, 0, indexOf(actual, "?")) : actual;
  for (const kind of split(required, "|")) { if (known === kind) { return; } }
  requireKnownKind(syntax, actual, required, types.subject);
}
