import { parse, stringify } from "jayess:csv";
import { print } from "jayess:console";

function main() {
  const input = "name,note\r\né,\"line 1\r\nline \"\"2\"\"\"\r\nlast,\r\n";
  const expected = "name,note\né,\"line 1\r\nline \"\"2\"\"\"\nlast,\"\"";
  const rows = parse(input);
  if (stringify(rows) !== expected || stringify(parse(expected)) !== expected) { return 1; }
  if (stringify([["left", "right"], [], ["last"]]) !== "left,right\n\"\"\nlast") { return 2; }
  if (stringify([]) !== "" || stringify(parse("")) !== "") { return 3; }
  if (stringify(parse("\n")) !== "\"\"" || stringify(parse("a,")) !== "a,\"\"") { return 4; }
  try { parse("\"open"); return 5; } catch (message) {}
  try { parse("\"closed\"tail"); return 6; } catch (message) {}
  try { parse("un\"quoted"); return 7; } catch (message) {}
  print(42);
  return 42;
}
