import { any, delay, race, rejected, resolved, sleep, waitSync } from "jayess:async";
import { includes } from "jayess:string";

export function checksSelection() {
  const earlier = delay(42, 1);
  const later = delay(0, 25);
  waitSync(sleep(30));
  if (waitSync(race([later, earlier])) !== 42) { return false; }

  const single = resolved(42);
  try {
    waitSync(race([single, single]));
    return false;
  } catch (reason) {
    if (!includes(reason, "distinct tasks") || waitSync(single) !== 42) { return false; }
  }
  const unused = resolved(42);
  try {
    waitSync(any([unused, single]));
    return false;
  } catch (reason) {
    if (!includes(reason, "already consumed") || waitSync(unused) !== 42) { return false; }
  }

  var started = false;
  var finished = false;
  const slow = (async () => {
    started = true;
    await sleep(60000);
    finished = true;
    return 0;
  })();
  const fast = (async () => 42)();
  if (waitSync(race([slow, fast])) !== 42 || !started || finished) { return false; }

  const typed = { detail: "first slot" };
  const second = rejected("second slot");
  try {
    waitSync(any([(async () => { await sleep(1); throw typed; })(), second]));
    return false;
  } catch (reasons) {
    return reasons[0] === typed && reasons[1] === "second slot";
  }
}
