import { parse, stringify } from "jayess:dotenv";
import { get, set } from "jayess:object";
import { print } from "jayess:console";

function main() {
  const values = parse("  # comment\r\n Z = old \r\n\r\nZ=café=42\r\n A = \r\nquoted=\"literal\"");
  if (get(values, "Z") !== "café=42" || get(values, "A") !== "" || get(values, "quoted") !== "\"literal\"") { return 1; }
  set(values, "extra", "value#tag");
  const expected = "A=\nZ=café=42\nextra=value#tag\nquoted=\"literal\"";
  if (stringify(values) !== expected || stringify(parse(expected)) !== expected) { return 2; }
  if (stringify({ Z: "last", A: "first" }) !== "A=first\nZ=last" || stringify({}) !== "") { return 3; }
  try { parse("missing equals"); return 4; } catch (message) {}
  try { parse("=no key"); return 5; } catch (message) {}
  try { stringify({ key: "line\nbreak" }); return 6; } catch (message) {}
  print(42);
  return 42;
}
