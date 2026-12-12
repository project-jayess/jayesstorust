import { transpile, transpileFile, compileFile } from "jayesstorust";
import { argv } from "jayess:process";
import { print } from "jayess:console";
import { includes } from "jayess:string";
import { get, mutable, push } from "jayess:array";

function main() {
  const args = mutable([""]);
  for (const arg of argv()) { push(args, arg); }
  const entry = get(args, 2) ?? "";
  const sourceOutput = get(args, 3) ?? "";
  const buildOutput = get(args, 4) ?? "";
  const options = { packageJson: get(args, 5) ?? "" };
  if (entry === "" || sourceOutput === "") { return 2; }
  const source = "function main() { return 42; }";
  const rust = transpile(source);
  if (rust !== transpile(source)) { return 1; }
  if (!includes(rust, "fn main()")) { return 1; }
  print(transpileFile(entry, sourceOutput, options).entryPath);
  if (buildOutput !== "") { print(compileFile(entry, buildOutput, options).executablePath); }
  return 0;
}
