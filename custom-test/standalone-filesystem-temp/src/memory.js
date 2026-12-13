import { transpile } from "jayesstorust";
import { includes } from "jayess:string";

function main() {
  const shapeOnly = 'import { isUuid, v4 } from "jayess:uuid"; function main() { return isUuid("invalid") ? 1 : 0; }';
  const rust = transpile(shapeOnly);
  if (rust !== transpile(shapeOnly) || !includes(rust, "fn uuid_isUuid") || includes(rust, "::Uuid::new_v4")) { return 1; }
  const needsCargo = 'import * as fs from "jayess:fs"; function main() { const allocate = fs.tempFileSync; }';
  try { transpile(needsCargo); }
  catch (reason) { return includes(reason, "requires transpileFile() to emit Cargo dependencies") ? 42 : 2; }
  return 3;
}
