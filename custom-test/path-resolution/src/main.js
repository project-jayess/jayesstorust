import * as path from "jayess:path";
import { print } from "jayess:console";

function main() {
  const cwd = path.resolve();
  if (!path.isAbsolute(cwd) || path.resolve("") !== cwd) { return 1; }
  const source = path.resolve("project", "drafts", "..", "src");
  const destination = path.resolve("project", "tests", "probe.js");
  if (source !== path.join(cwd, "project", "src")) { return 2; }
  if (path.resolve("ignored", source) !== source) { return 3; }
  const result = path.relative(source, destination);
  if (result !== path.join("..", "tests", "probe.js")) { return 4; }
  if (path.relative(source, source) !== "" || path.relative(".", "project") !== "project") { return 5; }
  if (path.separator() === "\\" && path.relative("C:\\one", "D:\\two") !== "D:\\two") { return 6; }
  print(result);
  return 42;
}
