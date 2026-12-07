import * as thread from "jayess:thread";
import { print } from "jayess:console";

function fail() {
  throw "worker failure";
}

function attempt(ok) {
  try {
    if (ok) { return 42; }
    throw "fallback";
  } catch (message) {
    return message === "fallback" ? 42 : 0;
  }
}

function main() {
  var observed = "";
  try {
    try { fail(); } catch (message) { throw message; }
  } catch (message) {
    observed = message;
  }
  if (observed !== "worker failure" || attempt(true) !== 42 || attempt(false) !== 42) { return 1; }
  const failed = thread.joinResult(thread.spawn(fail, []));
  if (failed.ok || failed.error !== observed) { return 2; }
  try {
    thread.join(thread.spawn(fail, []));
    return 3;
  } catch (message) {
    if (message !== observed) { return 4; }
  }
  print(42);
  return 42;
}
