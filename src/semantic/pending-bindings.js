export function scopeWithPendingBindings(scope, names) {
  if (!names?.length) return scope;
  const bindings = new Map(scope.bindings);
  // The initializer shadows outer bindings before it supplies a value.
  for (const name of names) bindings.set(name, { type: undefined });
  return { ...scope, bindings };
}
