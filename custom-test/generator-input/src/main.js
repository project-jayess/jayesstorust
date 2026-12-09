import { waitSync } from "jayess:async";
import { print } from "jayess:console";
import { checkSyncInput } from "./sync.js";
import { checkAsyncInput } from "./async.js";

function main() {
  if (!checkSyncInput()) { return 1; }
  if (!waitSync(checkAsyncInput())) { return 2; }
  print(42);
  return 42;
}
