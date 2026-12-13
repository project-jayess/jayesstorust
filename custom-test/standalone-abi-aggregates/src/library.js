export function round_trip({ point, title }, base) {
  const total = point === null ? base : base + point[0];
  return { point, total, title: `${title} ${total}` };
}

export function invalid_result(wrongLength) {
  if (wrongLength) { return ["missing field"]; }
  return ["staged UTF-8", "expected a number here"];
}

export function blank(record) {
  return [];
}
