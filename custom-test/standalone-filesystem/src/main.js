import { get } from "jayess:array";
import { argv } from "jayess:process";
import { print } from "jayess:console";
import { files } from "./data.js";
import { paths } from "./paths.js";
import { tree } from "./tree.js";

function main() {
  const root = get(argv(), 1) ?? "temp/standalone-filesystem";
  if (!paths(root) || !files(root) || !tree(root)) { return 1; }
  print(42);
  return 42;
}
