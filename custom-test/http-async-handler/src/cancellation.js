import { allSettledConcurrent, cancel, createCancellationToken, waitSync, withCancellation } from "jayess:async";
import * as http from "jayess:http";
import { sleep } from "jayess:timers";
import { waitForEntry } from "./entry-gate.js";

async function stop(state, token) {
  await waitForEntry(state);
  cancel(token, "handler cancelled");
}

export function cancelHandler() {
  const state = { entered: false, continued: false };
  const server = http.createServer(async (request, reply) => {
    if (request.url === "/ready") {
      http.end(reply, "42");
      return;
    }
    if (request.url === "/fail") {
      await sleep(0);
      throw "handler failed";
    }
    state.entered = true;
    await sleep(2000);
    state.continued = true;
    http.end(reply, "late");
  });
  try {
    const url = `http://127.0.0.1:${http.localPort(server)}`;
    const token = createCancellationToken();
    const [stopped, client, sibling] = waitSync(allSettledConcurrent([
      withCancellation(http.dispatch(server), token),
      http.request({ url: `${url}/stop`, timeoutMillis: 1500 }),
      stop(state, token),
    ]));
    if (stopped.reason !== "handler cancelled" || client.value?.statusCode !== 500 ||
        sibling.status !== "fulfilled" || !state.entered || state.continued) { return false; }
    const [failed, failureReply] = waitSync(allSettledConcurrent([
      http.dispatch(server), http.request({ url: `${url}/fail`, timeoutMillis: 1500 }),
    ]));
    if (failed.reason !== "handler failed" || failureReply.value?.statusCode !== 500) { return false; }
    const [served, reused] = waitSync(allSettledConcurrent([
      http.dispatch(server), http.request({ url: `${url}/ready`, timeoutMillis: 1500 }),
    ]));
    const response = reused.value;
    return served.status === "fulfilled" && response !== null && http.text(response) === "42";
  } finally {
    http.close(server);
  }
}
