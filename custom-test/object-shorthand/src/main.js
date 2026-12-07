import { print } from "jayess:console";

function withStatus(name, active) {
  const account = { name, active };
  return { ...account, label: "profile" };
}

function main() {
  const name = "Victor";
  var active = false;
  const first = withStatus(name, active);
  active = true;
  const updated = { ...first, active };
  const { active: enabled, ...profile } = updated;
  if (first.active || !enabled || profile.name !== name || profile.label !== "profile") { return 1; }
  print(42);
  return 42;
}
