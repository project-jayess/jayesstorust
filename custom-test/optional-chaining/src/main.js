import { print } from "jayess:console";

var evaluations = 0;

function argument() {
  evaluations = evaluations + 1;
  return 0;
}

function getCallback(enabled) {
  return enabled ? (value) => value + 21 : null;
}

function getRecord(enabled) {
  return enabled ? { data: [21] } : null;
}

function main() {
  const absent = getCallback(false);
  const present = getCallback(true);
  const missing = getRecord(false);
  const record = getRecord(true);
  const values = record?.data;
  if (absent?.(argument()) === null && missing?.data?.[argument()] === null) {
    const first = present?.(argument()) ?? 0;
    const second = values?.[argument()] ?? 0;
    if (evaluations === 2) {
      const result = first + second;
      print(result);
      return result;
    }
  }
  return 0;
}
