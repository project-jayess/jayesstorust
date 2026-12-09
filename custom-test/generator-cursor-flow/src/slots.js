export function* throughAliases(initial, replacement, expected) {
  const holder = { cursor: initial };
  const alias = holder;
  alias.cursor = replacement;

  const list = [initial];
  const listAlias = list;
  listAlias[0] = holder.cursor;

  const result = yield* list[0];
  yield result === expected ? result?.total ?? 0 : 0;
}

export async function* throughAsyncAlias(initial, replacement) {
  const holder = { cursor: initial };
  const alias = holder;
  alias.cursor = replacement;
  const result = yield* holder.cursor;
  yield result?.total ?? 0;
}
