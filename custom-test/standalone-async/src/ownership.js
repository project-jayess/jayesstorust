import { resolved, waitSync } from "jayess:async";

export function checksStorage() {
  var slot = null;
  const task = (async () => slot)();
  try {
    slot = task;
    return false;
  } catch (reason) {
    if (reason !== "Cyclic captured binding storage") { return false; }
  }
  if (waitSync(task) !== null) { return false; }
  slot = task;

  const items = [null];
  const item = resolved(items);
  try {
    items[0] = item;
    return false;
  } catch (reason) {
    if (reason !== "Cyclic container storage") { return false; }
  }
  if (waitSync(item) !== items) { return false; }

  // A parameter unused by the deferred body does not retain the container.
  const ignore = async unused => 42;
  items[0] = ignore(items);
  return waitSync(items[0]) === 42;
}
