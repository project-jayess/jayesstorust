import { Base } from "./base.js";
import { Forward } from "./derived.js";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";
import { includes } from "jayess:string";

function escaped() {
  const original = new Forward();
  return { method: original.totalAsync, closure: original.later() };
}

function wrongKind() {
  var value = "";
  value = "wrong kind";
  return value;
}

function main() {
  if (Forward.before !== 21 || Base.snapshot !== Forward.snapshot) { return 1; }
  Forward.shared = 22;
  if (Base.snapshot() !== 22) { return 2; }
  const value = new Forward(10);
  const alias = value;
  const { initial, ...rest } = alias;
  if (value !== alias || initial !== 11 || rest.marker !== 0 || rest["#amount"] !== null) { return 3; }
  try {
    alias.handler = alias.total;
    return 4;
  } catch (reason) {
    if (!includes(reason, "Cyclic container storage")) { return 5; }
  }
  try {
    alias.marker = wrongKind();
    return 6;
  } catch (reason) {
    if (!includes(reason, "requires number") || value.marker !== 0) { return 7; }
  }
  const result = escaped();
  if (result.closure() !== 20) { return 8; }
  const score = waitSync(result.method());
  print(score);
  return score;
}
