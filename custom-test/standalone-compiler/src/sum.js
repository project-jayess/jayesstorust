export function total(values) {
  var sum = 0;
  for (const value of values) { sum = sum + value; }
  return sum;
}
