const base = 40;

export function guarded(enabled) {
  if (!enabled) { throw "request declined"; }
  return { total: base + 2, label: "ready" };
}

export function notify(enabled) {
  if (!enabled) { throw ""; }
}

export function choice(value) {
  return value;
}
