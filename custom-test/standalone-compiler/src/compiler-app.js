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
  if (entry === "--transpile-source") {
    print(transpile(sourceOutput));
    return 0;
  }
  const options = { packageJson: get(args, 5) ?? "", cargoManifest: get(args, 6) ?? "" };
  if (entry === "" || (sourceOutput === "" && buildOutput === "")) { return 2; }
  const source = 'import * as numbers from "jayess:number"; import { waitSync } from "jayess:async"; async function read() { return numbers.parseFloat("42") ?? 0; } function main() { return waitSync(read()); }';
  const rust = transpile(source);
  if (rust !== transpile(source)) { return 1; }
  if (!includes(rust, "fn main()")) { return 1; }
  if (sourceOutput !== "") { print(transpileFile(entry, sourceOutput, options).entryPath); }
  if (buildOutput !== "") {
    const built = compileFile(entry, buildOutput, options);
    print(built.libraryPath ?? built.executablePath ?? "");
  }
  return 0;
}
