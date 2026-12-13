import { left } from "rust:low";
import { right } from "rust:high";
import { parse, stringify } from "jayess:toml";
import { get, asBoolean } from "jayess:json";
import { print } from "jayess:console";

function main() {
  const metadata = parse(stringify({ verified: true }));
  const verified = get(metadata, "verified");
  if (verified === null || asBoolean(verified) !== true) { return 1; }
  const result = left() + right();
  print(result);
  return result;
}
