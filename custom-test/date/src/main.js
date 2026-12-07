import * as date from "jayess:date";
import { print } from "jayess:console";

function main() {
  const epoch = date.fromUnixMillis(0);
  const previous = date.addMillis(epoch, -1);
  if (!date.isDate(epoch) || date.isDate(0) || date.toUnixMillis(previous) !== -1) { return 1; }
  if (date.toIsoString(previous) !== "1969-12-31T23:59:59.999Z" || date.diffMillis(epoch, previous) !== 1) { return 2; }
  const leap = date.parseIso("2024-02-29T03:04:05.006Z");
  if (leap === null || date.getUtcYear(leap) !== 2024 || date.getUtcMonth(leap) !== 2 || date.getUtcDay(leap) !== 29) { return 3; }
  if (date.getUtcHour(leap) !== 3 || date.getUtcMinute(leap) !== 4 || date.getUtcSecond(leap) !== 5 || date.getUtcMillisecond(leap) !== 6) { return 4; }
  if (date.parseIso("2023-02-29T03:04:05.006Z") !== null || date.parseIso("2024-02-29T03:04:05+00:00") !== null) { return 5; }
  if (date.toUnixMillis(date.now()) <= 0) { return 6; }
  try { date.fromUnixMillis(0.5); return 7; } catch (message) {}
  try { date.addMillis(epoch, 1e20); return 8; } catch (message) {}
  print(42);
  return 42;
}
