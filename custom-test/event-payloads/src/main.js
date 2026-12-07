import * as events from "jayess:events";
import { print } from "jayess:console";

function main() {
  const emitter = events.create("", 0, { enabled: false });
  var total = 0;
  const alias = events.on(emitter, "reading", (label, value, settings) => {
    if (label === "meter" && settings.enabled) { total = total + value; }
  });
  events.once(alias, "reading", (label, value, settings) => {
    if (label === "meter" && settings.enabled) { total = total + value * 2; }
  });
  if (events.emit(alias, "reading", "meter", 10, { enabled: true }) !== 2) { return 1; }
  if (events.emit(emitter, "reading", "meter", 12, { enabled: true }) !== 1) { return 2; }
  if (total !== 42) { return 3; }
  print(total);
  return 0;
}
