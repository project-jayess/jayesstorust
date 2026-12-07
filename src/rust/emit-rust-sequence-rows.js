export function collectRustSequenceRows(value, lifted, optionalRow, convertRow, target = "Vec<_>") {
  const row = convertRow("row");
  const convert = optionalRow ? `row.as_ref().map(|row| ${row})` : row;
  const collect = (rows) => `${rows}.iter().map(|row| ${convert}).collect::<${target}>()`;
  return lifted ? `${value}.as_ref().map(|rows| ${collect("rows")})` : collect(value);
}
