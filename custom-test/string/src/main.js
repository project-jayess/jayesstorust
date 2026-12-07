import * as text from "jayess:string";
import { print } from "jayess:console";

function main() {
  const input = text.trim("  é🐈hé  ");
  if (!text.startsWith(input, "é") || !text.endsWith(input, "hé") || !text.includes(input, "🐈")) { return 1; }
  if (text.indexOf(input, "h") !== 2 || text.indexOf(input, "z") !== -1) { return 2; }
  if (text.slice(input, 1, 3) !== "🐈h" || text.slice(input, 2) !== "hé" || text.slice(input, -2, 1) !== "é") { return 3; }
  if (text.slice(input, 9) !== "" || text.slice(input, 2, 1) !== "") { return 4; }
  var characters = 0;
  for (const character of text.split(input, "")) {
    if (character !== text.slice(input, characters, characters + 1)) { return 5; }
    characters = characters + 1;
  }
  var segments = 0;
  for (const segment of text.split(",é,,", ",")) {
    if (segments === 1 && segment !== "é") { return 5; }
    if (segments !== 1 && segment !== "") { return 5; }
    segments = segments + 1;
  }
  if (characters !== 4 || segments !== 4) { return 5; }
  if (text.replaceFirst("éé", "é", "a") !== "aé" || text.replaceAll("éé", "é", "a") !== "aa") { return 6; }
  if (text.replaceAll("é", "", "x") !== "é") { return 7; }
  if (text.padStart("🐈", 4, "é!") !== "é!é🐈" || text.padEnd("é", 3) !== "é  ") { return 8; }
  if (text.padEnd("é", 3, "") !== "é" || text.repeat("é", 2) !== "éé" || text.repeat("é", -1) !== "") { return 9; }
  if (text.toLower("AÉ") !== "aÉ" || text.toUpper("aé") !== "Aé") { return 10; }
  try { text.repeat("x", 1.5); return 11; } catch (message) {}
  try { text.padStart("x", 1e100); return 12; } catch (message) {}
  print(42);
  return 42;
}
