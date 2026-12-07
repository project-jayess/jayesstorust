import * as path from "jayess:path";
import { print } from "jayess:console";

function main() {
  const sep = path.separator();
  const windows = sep === "\\";
  const root = windows ? "C:\\" : "/";
  const joined = path.join(root, "project", ".", "drafts", "..", "main.js");
  if (!path.isAbsolute(joined) || path.isAbsolute("main.js")) { return 1; }
  if (path.basename(joined) !== "main.js" || path.extname(joined) !== ".js") { return 2; }
  if (path.dirname(joined) !== path.join(root, "project") || path.dirname("main.js") !== ".") { return 3; }
  if (path.normalize("../work/../src") !== (windows ? "..\\src" : "../src") || path.join() !== ".") { return 4; }
  if (path.extname(".profile") !== "" || path.delimiter() !== (windows ? ";" : ":")) { return 5; }
  print(joined);
  return 42;
}
