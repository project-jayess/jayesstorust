import { spawn, waitSync } from "jayess:async";
import { create, receiveWithin, send } from "jayess:channel";
import { sleep } from "jayess:timers";
import { print } from "jayess:console";

async function score(ready, release, value) {
  await sleep(0);
  send(ready, true);
  if (receiveWithin(release, 5000) === null) { throw "release timed out"; }
  return { value: value };
}

async function fail() {
  throw "background failure";
}

async function collect(left, right) {
  const first = await left;
  const second = await right;
  return first.value + second.value;
}

function main() {
  const ready = create(false);
  const release = create(false);
  const left = spawn(score, [ready, release, 19]);
  const right = spawn(score, [ready, release, 23]);
  if (receiveWithin(ready, 5000) !== true || receiveWithin(ready, 5000) !== true) { return 1; }
  send(release, true);
  send(release, true);
  if (waitSync(collect(left, right)) !== 42) { return 2; }
  try { waitSync(spawn(fail, [])); return 3; } catch (message) {
    if (message !== "background failure") { return 4; }
  }
  print(42);
  return 42;
}
