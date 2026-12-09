export function prepareRustMapRows(map, value, setup, lifted, prepare) {
  const rows = prepare(map.inputSequence, value, setup, lifted);
  const collect = (source) => `(${source}).into_iter().collect::<std::collections::${map.map}<_, _>>()`;
  const owned = lifted ? `(${rows}).map(|rows| ${collect("rows")})` : collect(rows);
  if (!map.borrowed) return owned;
  const storage = `${value}_map`;
  setup.push(`let ${storage} = ${owned};`);
  return lifted ? `${storage}.as_ref()` : `&${storage}`;
}

export function emitRustMapRowsResult(map, code, borrowed, convert) {
  const shared = borrowed || map.borrowed;
  const rows = `(${code}).${shared ? "iter" : "into_iter"}()`;
  const value = convert(map.row, "entry", shared);
  const collect = (source) => `std::rc::Rc::new(${source}.map(|entry| ${value}).collect::<Vec<_>>())`;
  if (map.map === "BTreeMap") return collect(rows);
  return `{
    let mut rows = ${rows}.collect::<Vec<_>>();
    rows.sort_unstable_by(|(left, _), (right, _)| left.cmp(right));
    ${collect("rows.into_iter()")}
  }`;
}
