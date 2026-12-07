import { isUuid, v4 } from "jayess:uuid";
import { slice, includes } from "jayess:string";
import { print } from "jayess:console";

function main() {
  const first = v4();
  const second = v4();
  if (!isUuid(first) || !isUuid(second) || first === second) { return 1; }
  if (slice(first, 14, 15) !== "4" || !includes("89ab", slice(first, 19, 20))) { return 2; }
  if (!isUuid("zzzzzzzz-zzzz-zzzz-zzzz-zzzzzzzzzzzz")) { return 3; }
  if (isUuid("00000000-0000-0000-0000-00000000000") || isUuid("000000000000-0000-0000-000000000000")) { return 4; }
  print(42);
  return 42;
}
