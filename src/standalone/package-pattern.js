import { endsWith, indexOf, slice, startsWith } from "jayess:string";

function size(value) {
  var count = 0;
  for (const character of value) { count = count + 1; }
  return count;
}

export function selectPattern(names, key) {
  const keySize = size(key);
  var match = { name: "", prefix: -1, suffix: -1 };
  for (const name of names) {
    if (!startsWith(name, "./")) { continue; }
    const prefix = indexOf(name, "*");
    if (prefix < 0) { continue; }
    const tail = slice(name, prefix + 1);
    const suffix = size(tail);
    if (indexOf(tail, "*") >= 0 || keySize <= prefix + suffix ||
        !startsWith(key, slice(name, 0, prefix)) || !endsWith(key, tail)) { continue; }
    if (prefix < match.prefix || (prefix === match.prefix && suffix <= match.suffix)) { continue; }
    match = { name, prefix, suffix };
  }
  return { name: match.name, capture: match.name === "" ? "" : slice(key, match.prefix, keySize - match.suffix) };
}
