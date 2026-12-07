import * as map from "jayess:collections/map";
import * as set from "jayess:collections/set";
import * as watch from "jayess:watch";
import { cancel, cancellationReason, createCancellationToken, isCancellationToken } from "jayess:async";
import { print } from "jayess:console";

function main() {
  const token = createCancellationToken();
  const other = createCancellationToken();
  const watcher = watch.watch(".");
  const separate = watch.watch(".");
  const collection = map.fromEntries([[watcher, token], [token, watcher]]);
  const returnedToken = map.get(collection, watcher);
  const returnedWatcher = map.get(collection, token);
  if (map.has(collection, separate) || map.has(collection, other)) { return 1; }
  if (isCancellationToken(returnedToken)) {
    cancel(token, "shared");
    if (returnedToken !== token || cancellationReason(returnedToken) !== "shared") { return 2; }
  } else { return 3; }
  if (watch.isWatcher(returnedWatcher)) {
    if (returnedWatcher !== watcher) { return 4; }
    watch.close(returnedWatcher);
  } else { return 5; }
  const members = set.fromValues([token, returnedToken, watcher, separate]);
  const remaining = set.difference(members, set.fromValues([watcher, other]));
  if (set.size(members) !== 3 || set.size(remaining) !== 2) { return 6; }
  if (!set.has(remaining, token) || !set.has(remaining, separate)) { return 7; }
  watch.close(separate);
  print(42);
  return 42;
}
