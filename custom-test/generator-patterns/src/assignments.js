import { completion, next } from "jayess:iterator";

function* assign(destination, source) {
  var last = 0;
  [destination[(yield "target") ?? 0] = (yield "fallback") ?? 19, last] = source;
  return destination[0] + last;
}

export function checkAssignments() {
  const destination = [0];
  const source = [null, 0];
  const it = assign(destination, source);
  const fallback = next(it);
  if (fallback.done || fallback.value !== "fallback" || destination[0] !== 0) { return false; }
  const target = next(it);
  if (target.done || target.value !== "target" || destination[0] !== 0) { return false; }
  source[1] = 23;
  const end = next(it);
  const result = completion(it, 0);
  return end.done && result.value === 42 && destination[0] === 19;
}
