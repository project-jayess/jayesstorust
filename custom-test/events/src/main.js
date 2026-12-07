import * as events from "jayess:events";
import { print } from "jayess:console";

function main() {
  const emitter = events.create();
  var trace = 0;
  const first = () => { trace = trace * 10 + 1; };
  const second = () => { trace = trace * 10 + 2; };
  const alias = events.on(emitter, "ready", first);
  events.once(alias, "ready", second);
  events.on(alias, "ready", first);
  events.on(alias, "other", first);
  if (alias !== emitter || events.listenerCount(alias, "ready") !== 3) { return 1; }
  if (events.emit(emitter, "ready") !== 3 || trace !== 121) { return 2; }
  if (events.emit(emitter, "ready") !== 2 || trace !== 12111) { return 3; }
  if (events.off(emitter, "ready", second) !== 0) { return 4; }
  const sameListener = first;
  if (events.off(emitter, "ready", sameListener) !== 2) { return 5; }
  if (events.emit(emitter, "ready") !== 0 || events.listenerCount(emitter, "other") !== 1) { return 6; }
  print(trace);
  return 0;
}
