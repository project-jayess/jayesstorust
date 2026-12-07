import { add_sample, tail_samples, flags, verify_flags, sample_count } from "rust:scalar-probe";
import * as array from "jayess:array";
import { print } from "jayess:console";

function optionalFlags(enabled) {
  return enabled ? [true, false] : null;
}

function main() {
  const values = array.mutable([0, 40]);
  const tail = tail_samples(add_sample(values));
  if (sample_count(values, array.push(values, 100)) !== 3) { return 1; }
  if (sample_count([], 0) !== 0 || !verify_flags([true, false])) { return 2; }
  var total = 0;
  for (const value of tail) { total = total + value; }
  if (total !== 42 || !verify_flags(flags()) || verify_flags(null)) { return 3; }
  if (!verify_flags(optionalFlags(true)) || verify_flags(optionalFlags(false))) { return 4; }
  print(total);
  return total;
}
