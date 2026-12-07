import { waitSync } from "jayess:async";
import { run } from "jayess:subprocess";
import { argv } from "jayess:process";
import { print, write } from "jayess:console";

async function seed(state) {
  state.started = true;
  return 19;
}

async function score(executable, state) {
  const child = run(executable, ["--child"]);
  const first = await seed(state);
  const result = await child;
  if (result.exitCode !== 0 || result.stdout !== "é") { throw "wrong child output"; }
  return first + 23;
}

async function failing() { throw "async failure"; }

function main() {
  var executable = "";
  for (const arg of argv()) {
    if (arg === "--child") { write("é"); return 0; }
    if (executable === "") { executable = arg; }
  }
  const state = { started: false };
  const task = score(executable, state);
  if (state.started) { return 1; }
  const result = waitSync(task);
  if (result !== 42 || !state.started) { return 2; }
  try { waitSync(failing()); return 3; } catch (message) {
    if (message !== "async failure") { return 4; }
  }
  print(result);
  return result;
}
