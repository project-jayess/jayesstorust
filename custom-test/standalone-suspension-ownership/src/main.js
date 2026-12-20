import { print } from "jayess:console";
import { expiredLocal } from "./block.js";
import { overlappingEvaluations } from "./overlap.js";
import { ordinaryLocals } from "./locals.js";
import { suspendedOperands } from "./assignments.js";

function main() {
  if (!expiredLocal()) { return 1; }
  if (!overlappingEvaluations()) { return 2; }
  if (!ordinaryLocals()) { return 3; }
  if (!suspendedOperands()) { return 4; }
  print(42);
  return 42;
}
