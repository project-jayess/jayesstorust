import { isAsync, resolved, waitSync } from "jayess:async";
import { print } from "jayess:console";
import { verifyRecovery } from "./recovery.js";

function collect(value) {
  if (isAsync(value)) { return waitSync(value); }
  return value;
}

function main() {
  const record = { value: 23 };
  const pending = resolved(record);
  record.value = 42;
  if (!isAsync(pending) || waitSync(pending) !== record) { return 9; }
  if (!isAsync(pending) || isAsync(null)) { return 10; }
  const maybe = record.value === 42 ? resolved(42) : 0;
  if (collect(maybe) !== 42) { return 11; }
  const recovery = verifyRecovery();
  if (recovery !== 0) { return recovery; }
  print(42);
  return 42;
}
