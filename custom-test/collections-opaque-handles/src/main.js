import * as map from "jayess:collections/map";
import * as set from "jayess:collections/set";
import * as regex from "jayess:regex";
import * as crypto from "jayess:crypto";
import { equals, fromUtf8 } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const pattern = regex.create("^answer$", "i");
  const separate = regex.create("^answer$", "i");
  const hash = crypto.createHash("sha256");
  const registry = map.fromEntries([[pattern, hash], [hash, pattern]]);
  const savedPattern = map.get(registry, hash);
  const savedHash = map.get(registry, pattern);
  if (!regex.isRegex(savedPattern) || savedPattern !== pattern || !regex.test(savedPattern, "ANSWER")) { return 1; }
  if (!crypto.isHash(savedHash) || savedHash !== hash || map.has(registry, separate)) { return 2; }

  const members = set.fromValues([pattern, savedPattern, separate, savedHash, hash]);
  if (set.size(members) !== 3 || !set.deleteValue(members, savedPattern) || !set.has(members, separate)) { return 3; }
  const data = fromUtf8("answer");
  crypto.updateHash(savedHash, data);
  if (!equals(crypto.digestHash(hash), crypto.sha256(data))) { return 4; }
  print(42);
  return 42;
}
