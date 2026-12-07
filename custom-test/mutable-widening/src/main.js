import { print } from "jayess:console";

function main() {
  var status = null;
  if (status !== null) { return 1; }
  const message = "working";
  const update = () => { status = message; };
  update();
  if (status !== "working") { return 2; }
  for (var i = 0; i < 1; i++) {
    const status = 8;
    if (status * 2 !== 16) { return 3; }
  }
  const score = 42;
  const alias = score;
  var finalValue = null;
  if (status === "working") { finalValue = alias; }
  status = finalValue;
  if (status !== 42) { return 4; }
  print(status);
  return 42;
}
