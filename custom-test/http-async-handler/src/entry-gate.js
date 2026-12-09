import { sleep } from "jayess:timers";

export async function waitForEntry(state) {
  for (var attempt = 0; attempt < 100; attempt = attempt + 1) {
    if (state.entered) { return; }
    await sleep(2);
  }
  throw "handler did not start";
}
