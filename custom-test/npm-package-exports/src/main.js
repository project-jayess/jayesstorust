import { score as base } from "@jayess-probe/scores";
import { score as extra } from "@jayess-probe/scores/features/nested/value.js";
import { score as exact } from "@jayess-probe/scores/features/pick.js";
import { score as preferred } from "@jayess-probe/scores/features/preferred/value.js";
import { print } from "jayess:console";

function main() {
  if (base() !== 19 || exact() !== 19 || preferred() !== 19) { return 1; }
  const result = base() + extra();
  print(result);
  return result;
}
