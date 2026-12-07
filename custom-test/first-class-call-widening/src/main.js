import { print } from "jayess:console";

function select(mode) {
  return mode === 0 ? "named" : false;
}

function invoke(callback, value) {
  return callback(value);
}

function main() {
  const named = select;
  const text = "captured";
  const callback = (mode) => mode === 0 ? text : null;
  const tools = { read: callback };
  const optional = true ? callback : null;
  var status = 42;
  status = invoke(named, 0);
  if (status !== "named") { return 1; }
  status = invoke(named, 1);
  if (status !== false) { return 2; }
  status = tools.read(0);
  if (status !== "captured") { return 3; }
  status = optional?.(1);
  if (status !== null) { return 4; }
  print(42);
  return 42;
}
