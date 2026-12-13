export function total(base = 0, ...extra) {
  var sum = base;
  for (const item of extra) { sum = sum + item; }
  return sum;
}
