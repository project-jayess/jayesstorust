import { print } from "jayess:console";
import { isUuid, v4 } from "jayess:uuid";
import { slice } from "jayess:string";
import { invalidName, temporaryPaths } from "./paths.js";

function main() {
  const identifier = v4();
  if (!isUuid(identifier) || slice(identifier, 14, 15) !== "4" || identifier === v4()) { return 1; }
  if (!temporaryPaths(identifier) || !invalidName()) { return 2; }
  print(42);
  return 42;
}
