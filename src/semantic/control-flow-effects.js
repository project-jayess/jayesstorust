export const next = 1;
export const returned = 2;
export const broken = 4;
export const continued = 8;
export const thrown = 16;

export function loopEffect(kind, body) {
  const exits = body & (returned | thrown);
  return loopCanTestFalse(kind, body) || body & broken ? exits | next : exits;
}

export function loopCanTestFalse(kind, body) {
  return kind !== "doWhile" || Boolean(body & (next | continued));
}

export function switchEffect(cases, branchEffects) {
  const initial = cases.some(({ label }) => label === null) ? 0 : next;
  return branchEffects.reduce((effect, branch) =>
    effect | (branch & ~broken) | (branch & broken ? next : 0), initial);
}

export function catchEffect(protectedFlow, handlerFlow) {
  return (protectedFlow & ~thrown) | handlerFlow;
}

export function finallyEffect(pending, cleanup) {
  return (cleanup & ~next) | (cleanup & next ? pending : 0);
}
