export function multiply(left, right) {
  return left * right;
}

var saved = 0;

export function save(value) {
  saved = value;
}

export function isReady() {
  return saved === 42;
}

export function setWhen(enabled, value) {
  if (enabled === true) { saved = value; }
}

export function maybeNumber(value) {
  return value >= 0 ? value : null;
}

export function maybeBoolean(value) {
  return value >= 0 ? value === 42 : null;
}

export function useOptional(value, enabled) {
  if (enabled === null) { return 1; }
  if (!enabled) { return 2; }
  return value ?? 42;
}

export function pair(value) {
  return [value, value === 42, value >= 0 ? value : null];
}

export function nested(value) {
  return { data: [value, { ready: value === 42 }], valid: value >= 0 };
}

export function summarize(input) {
  const [number, settings] = input.data;
  if (!settings.enabled) { return 0; }
  return number + (input.extra ?? 2);
}

export function optionalRecord(input, enabled) {
  if (!enabled) { return null; }
  return { number: input?.number ?? 42, flag: input?.flag ?? false };
}
