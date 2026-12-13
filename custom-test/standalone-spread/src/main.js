import { print } from "jayess:console";

function change(values) {
  values[0] = 99;
  return 2;
}

function main() {
  const shared = { score: 5 };
  const user = { name: "Victor", active: false, shared };
  const updated = { ...user, active: true };
  const first = [20];
  const scores = [10, ...first, change(first), ...[5]];
  shared.score = 10;
  if (user.active || !updated.active || updated.name !== "Victor") { return 1; }
  if (scores[1] !== 20 || first[0] !== 99 || updated.shared !== user.shared) { return 1; }
  const result = scores[0] + scores[1] + scores[2] + updated.shared.score;
  print(result);
  return result;
}
