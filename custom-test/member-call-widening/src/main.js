import { print } from "jayess:console";

function nameOf(record) {
  const settings = record.settings;
  return settings.name;
}

function itemAt(items, index) {
  return items[index];
}

function fieldOrDefault(record, key) {
  return record?.[key] ?? "missing";
}

function main() {
  const config = { settings: { name: "ready" } };
  const items = [false, "other"];
  var status = 42;
  status = nameOf(config);
  if (status !== "ready") { return 1; }
  status = itemAt(items, 0);
  if (status !== false) { return 2; }
  status = itemAt(items, 2);
  if (status !== null) { return 3; }
  status = fieldOrDefault({ label: "present" }, "label");
  if (status !== "present") { return 4; }
  status = fieldOrDefault(null, "label");
  if (status !== "missing") { return 5; }
  print(42);
  return 42;
}
