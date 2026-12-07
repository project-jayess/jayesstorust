import { print } from "jayess:console";

function pick(key, { [key]: value = "fallback", ...rest }) {
  const { extra = value } = rest;
  return extra;
}

function tail([head, ...remaining]) {
  const [value = "empty"] = remaining;
  return value;
}

function main() {
  var result = 42;
  result = pick("primary", { primary: "ready" });
  if (result !== "ready") { return 1; }
  result = pick("missing", {});
  if (result !== "fallback") { return 2; }
  result = tail([0, "tail"]);
  if (result !== "tail") { return 3; }
  result = tail([0]);
  if (result !== "empty") { return 4; }
  print(42);
  return 42;
}
