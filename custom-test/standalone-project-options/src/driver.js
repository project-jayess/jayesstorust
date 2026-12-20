import { transpile, transpileFile, compileFile } from "jayesstorust";
import { argv } from "jayess:process";
import { parse } from "jayess:json";
import { print } from "jayess:console";
import { get, mutable, push } from "jayess:array";

function main() {
  const args = mutable([""]);
  for (const item of argv()) { push(args, item); }
  const entry = get(args, 2) ?? "";
  const rust = get(args, 3) ?? "";
  const native = get(args, 4) ?? "";
  const options = parse(get(args, 5) ?? "{}");
  if (entry === "") {
    print(transpile(rust, options));
    return 0;
  }
  if (rust !== "") { print(transpileFile(entry, rust, options).entryPath); }
  if (native !== "") { print(compileFile(entry, native, options).executablePath ?? ""); }
  return 0;
}
