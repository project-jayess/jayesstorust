import { rejected, retry, waitSync } from "jayess:async";
import { print } from "jayess:console";

function fail(value) { throw value; }

function forward(callback) {
  try { callback?.(); }
  finally {}
}

function finish(value) {
  try { fail(value); }
  finally { return 42; }
}

function checkIdentity(scores) {
  try {
    const callback = () => fail(scores);
    forward(callback);
    return false;
  } catch (reason) {
    return reason === scores;
  }
}

function waitFailure() { return waitSync(retry(() => waitSync(rejected(42)), 2)); }

function main() {
  if (!checkIdentity([19, 23])) { return 1; }
  if (finish([19, 23]) !== 42) { return 2; }
  try { waitFailure(); return 3; }
  catch (reason) {
    if (reason !== 42) { return 4; }
    print(42);
    return 42;
  }
}
