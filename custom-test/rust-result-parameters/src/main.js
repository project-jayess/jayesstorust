import { fail, label, score, state, sum } from "rust:result-probe";
import { print } from "jayess:console";

function invalid(reading) {
  try {
    score(reading);
  } catch (message) {
    return message === "Result requires exactly one present variant";
  }
  return false;
}

function errors() {
  if (!invalid({ ok: null, err: null }) || !invalid({ ok: [1], err: ["error"] })) {
    return false;
  }
  try {
    fail();
  } catch (message) {
    return message === "measurement unavailable";
  }
  return false;
}

function main() {
  const total = sum([{ ok: [39], err: null }, { err: ["low"], ok: null }]);
  if (score({ ok: [42], err: null }) !== 42 || total !== 42) { return 1; }
  if (label({ ok: ["café"], err: null }) !== "café") { return 2; }
  if (state(null) !== 0 || state({ ok: [null], err: null }) !== 1 ||
      state({ ok: null, err: [true] }) !== 2 || !errors()) { return 3; }
  print(total);
  return total;
}
