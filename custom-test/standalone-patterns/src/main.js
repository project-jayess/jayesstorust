import { print } from "jayess:console";

var calls = 0;

function scores() {
  calls = calls + 1;
  return [10, 20, 30];
}

function main() {
  const [first, ...remaining] = scores();
  const user = { name: "Victor", active: false, "rank-value": 2, note: null };
  const { active, ["rank-value"]: rank, ...profile } = user;
  const [, [extra = rank] = []] = [0];
  var total = first + remaining[0] + extra;
  for (var [index, step] = [0, 2]; index < 2; index++) { total = total + step; }
  for (const { value } of [{ value: 3 }, { value: 3 }]) { total = total + value; }
  if (calls !== 1 || active || profile.name !== "Victor" || profile["active"] !== null) { return 1; }
  print(total);
  return total;
}
