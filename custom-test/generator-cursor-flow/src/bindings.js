export function* rebind(initial, replacement, replace) {
  var cursor = initial;
  yield 1;
  if (replace) {
    yield 2;
    cursor = replacement;
  }
  const result = yield* cursor;
  yield result?.total ?? 0;
}
