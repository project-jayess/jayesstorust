import * as map from "jayess:collections/map";
import * as set from "jayess:collections/set";
import * as timers from "jayess:timers";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";

function main() {
  const first = timers.setTimeout(() => 42, 0);
  const second = timers.setTimeout(() => 99, 0);
  const tokens = map.fromEntries([["first", first.token], [first.token, "scheduled"]]);
  const saved = map.get(tokens, "first");
  if (!timers.isTimerToken(saved) || saved !== first.token || map.has(tokens, second.token)) { return 1; }

  const pending = set.fromValues([first.token, saved, second.token]);
  if (set.size(pending) !== 2 || !set.deleteValue(pending, saved) || set.has(pending, first.token)) { return 2; }
  timers.clearTimeout(second);
  const result = waitSync(first.done);
  if (result !== 42 || waitSync(second.done) !== null || !set.has(pending, second.token)) { return 3; }
  if (map.get(tokens, saved) !== "scheduled" || timers.isTimerToken(map.get(tokens, saved))) { return 4; }
  print(result);
  return 42;
}
