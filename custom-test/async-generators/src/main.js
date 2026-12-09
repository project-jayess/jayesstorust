import { waitSync } from "jayess:async";
import { print } from "jayess:console";
import { checkDelegation } from "./delegation.js";
import { checkFailure } from "./failure.js";
import { checkPulls } from "./pulls.js";

function main() {
  if (!waitSync(checkDelegation())) { return 1; }
  if (!waitSync(checkFailure())) { return 2; }
  if (!waitSync(checkPulls())) { return 3; }
  print(42);
  return 42;
}
