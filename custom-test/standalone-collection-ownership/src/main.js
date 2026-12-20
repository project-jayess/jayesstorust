import * as map from "jayess:collections/map";
import * as set from "jayess:collections/set";
import * as events from "jayess:events";
import * as object from "jayess:object";
import { print } from "jayess:console";

function collections() {
  const items = map.create();
  const keys = set.create();
  if (items) { return 1; }
  if (keys) { return 1; }
  const metadata = object.mutable({ id: 42 });
  map.set(items, metadata, metadata);
  set.add(keys, metadata);
  if (!items || !keys || map.get(items, metadata) !== metadata) { return 2; }
  try { object.set(metadata, "items", items); return 3; } catch (error) {}
  try { object.set(metadata, "keys", keys); return 4; } catch (error) {}
  try { map.setAll(items, [["new", 1], ["invalid", []]]); return 5; } catch (error) {}
  if (object.has(metadata, "items") || map.has(items, "new") || !set.has(keys, metadata)) { return 6; }
  return 0;
}

function emitter() {
  const state = object.mutable({ count: 0 });
  const source = events.create({ count: 0 });
  const receive = (message) => { object.set(state, "count", message.count); };
  events.on(source, "ready", receive);
  try { object.set(state, "source", source); return 7; } catch (error) {}
  const cycle = (message) => { events.listenerCount(source, "ready"); };
  try { events.on(source, "ready", cycle); return 8; } catch (error) {}
  try { events.emit(source, "ready", { count: "bad" }); return 9; } catch (error) {}
  if (events.emit(source, "ready", { count: 42 }) !== 1 || object.get(state, "count") !== 42) { return 10; }
  return 0;
}

function main() {
  const result = collections() || emitter();
  if (result !== 0) { return result; }
  print(42);
  return 42;
}
