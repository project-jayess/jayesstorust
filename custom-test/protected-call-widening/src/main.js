import { print } from "jayess:console";

function outcome(mode) {
  try {
    if (mode === 0) { return null; }
    throw "caught";
  } catch (message) {
    return message;
  } finally {
    if (mode === 2) { return true; }
  }
}

function override() {
  try { return { value: 0 }; }
  finally { return "override"; }
}

function main() {
  var status = 42;
  status = outcome(0);
  if (status !== null) { return 1; }
  status = outcome(1);
  if (status !== "caught") { return 2; }
  status = outcome(2);
  if (status !== true) { return 3; }
  status = override();
  if (status !== "override") { return 4; }
  print(42);
  return 42;
}
