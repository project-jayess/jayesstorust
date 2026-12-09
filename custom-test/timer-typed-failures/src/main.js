import { isArray } from "jayess:array";
import { sleep, waitSync } from "jayess:async";
import { print } from "jayess:console";
import { runNext, setInterval, setTimeout } from "jayess:timers";

function checkTimeout(reason) {
  const failed = setTimeout((value) => { throw value; }, 0, [reason]);
  const next = setTimeout(() => 23, 0);
  if (!runNext() || waitSync(next.done) !== 23) { return false; }
  try { waitSync(failed.done); }
  catch (caught) { return isArray(caught) && caught === reason; }
  return false;
}

async function checkInterval(reason) {
  const failed = setInterval(async (value) => {
    await sleep(0);
    throw value;
  }, 1, [reason]);
  try { await failed.done; }
  catch (caught) { return isArray(caught) && caught === reason; }
  return false;
}

function main() {
  const reason = [19, 23];
  if (!checkTimeout(reason) || !waitSync(checkInterval(reason)) || runNext()) { return 1; }
  print(42);
  return 42;
}
