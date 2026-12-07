import { flag, option, parse, parseArgv, positional } from "jayess:cli";
import { print } from "jayess:console";

function main() {
  const parsed = parse(["input", "--name=old", "--name", "new", "--empty=", "--verbose", "-v", "--", "--literal"]);
  if (!flag(parsed, "verbose") || !flag(parsed, "v") || flag(parsed, "absent")) { return 1; }
  if (option(parsed, "name", "") !== "new" || option(parsed, "empty", "missing") !== "" ||
      option(parsed, "absent", "default") !== "default") { return 2; }
  if (positional(parsed, 0, "") !== "input" || positional(parsed, 1, "") !== "--literal" ||
      positional(parsed, -1, "default") !== "default") { return 3; }
  const native = parseArgv();
  if (option(native, "probe", "42") !== "42") { return 4; }
  print(42);
  return 42;
}
