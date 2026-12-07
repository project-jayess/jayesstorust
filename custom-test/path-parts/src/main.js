import * as path from "jayess:path";
import { print } from "jayess:console";

function main() {
  const root = path.separator() === "\\" ? "C:\\" : "/";
  const original = path.join(root, "project", "archive.tar.gz");
  const parts = path.parse(original);
  if (parts.root !== root || parts.dir !== path.join(root, "project")) { return 1; }
  if (parts.base !== "archive.tar.gz" || parts.ext !== ".gz" || parts.name !== "archive.tar") { return 2; }
  if (path.format(parts) !== original || path.format(path.parse(root)) !== root) { return 3; }
  if (path.format({ name: "main", ext: "js" }) !== "main.js" || path.format({}) !== "") { return 4; }
  if (path.format({ base: ".profile", name: "ignored", ext: ".js" }) !== ".profile") { return 5; }
  const hidden = path.parse(".profile");
  if (hidden.ext !== "" || hidden.dir !== "") { return 6; }
  print(path.format(parts));
  return 42;
}
