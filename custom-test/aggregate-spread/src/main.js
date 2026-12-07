import { print } from "jayess:console";

function readUser(user, tally) {
  tally.calls = tally.calls + 1;
  return user;
}

function changeScore(user) {
  user.score = 99;
  return true;
}

function combined(user, tally) {
  return { ...{}, ...readUser(user, tally), label: changeScore(user), active: true, ...{ label: "profile" } };
}

function main() {
  const user = { name: "Victor", active: false, score: 19, details: { points: 23 } };
  const tally = { calls: 0 };
  const updated = combined(user, tally);
  if (updated === user || !updated.active || user.active || tally.calls !== 1) { return 1; }
  if (updated.name !== "Victor" || updated.label !== "profile" || user.score !== 99) { return 2; }
  if (updated.details !== user.details) { return 3; }
  const details = updated.details;
  const [first, ...remaining] = [...[updated.score], ...[], details.points, 8];
  const { active, ...profile } = user;
  if (active || profile.name !== "Victor" || remaining[1] !== 8) { return 4; }
  const score = first + remaining[0];
  print(score);
  return score;
}
