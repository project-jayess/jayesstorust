import { globSync, matches } from "jayess:glob";
import { print } from "jayess:console";

function main() {
  if (!matches("a\\b\\é.txt", "**/?.txt") || !matches("a.txt", "**/*.txt")) { return 1; }
  if (matches("a/b.txt", "*.txt") || matches("a/b/c.txt", "a/*.txt")) { return 2; }
  const entries = globSync("custom-test/glob/fixtures", "**/*.txt");
  var count = 0;
  for (const entry of entries) {
    if (count === 0 && entry !== "nested/inner.txt") { return 3; }
    if (count === 1 && entry !== "top.txt") { return 3; }
    count = count + 1;
  }
  if (count !== 2) { return 3; }
  print(42);
  return 42;
}
