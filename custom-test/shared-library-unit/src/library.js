export function notify(value) {
  if (value !== null) { throw "expected null"; }
}

export function relay(state) {
  return state;
}

export function emptyShapes(items, record) {
  return { items: items, record: record };
}

export function nulls(items) {
  return items;
}
