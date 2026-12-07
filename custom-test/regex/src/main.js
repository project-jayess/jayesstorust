import * as regex from "jayess:regex";
import * as text from "jayess:string";
import { print } from "jayess:console";

function main() {
  const pattern = regex.create("^([a-z]+)([0-9]+)?$", "im");
  if (!regex.isRegex(pattern) || regex.isRegex("pattern") || !regex.test(pattern, "É\nAb12")) { return 1; }
  const captures = regex.exec(pattern, "Ab12");
  if (captures === null || regex.exec(pattern, "123") !== null) { return 2; }
  var index = 0;
  for (const captured of captures) {
    if (index === 0 && captured !== "Ab12" || index === 1 && captured !== "Ab" || index === 2 && captured !== "12") { return 3; }
    index = index + 1;
  }
  var count = 0;
  for (const match of regex.matchAll(pattern, "Ab12\nZ")) { count = count + 1; }
  if (index !== 3 || count !== 2) { return 4; }
  const spaces = regex.create(" +");
  count = 0;
  for (const part of regex.split(spaces, "a  b c")) { count = count + 1; }
  if (count !== 3 || !regex.test(regex.create("a.b", "s"), "a\nb")) { return 5; }
  if (regex.replaceFirst(spaces, "a  b c", "-") !== "a-b c" || regex.replaceAll(spaces, "a  b c", "-") !== "a-b-c") { return 6; }
  if (text.replaceFirst("Ab12", pattern, "$2:$1") !== "12:Ab" || text.replaceAll("a  b c", spaces, "-") !== "a-b-c") { return 7; }
  try { regex.create("["); return 8; } catch (message) {}
  try { regex.create("x", "ii"); return 9; } catch (message) {}
  try { regex.create("x", "g"); return 10; } catch (message) {}
  print(42);
  return 42;
}
