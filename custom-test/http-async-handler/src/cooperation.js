import { allSettledConcurrent, waitSync } from "jayess:async";
import * as http from "jayess:http";
import { sleep } from "jayess:timers";
import { waitForEntry } from "./entry-gate.js";

async function release(state) {
  await waitForEntry(state);
  state.released = true;
}

export function cooperate() {
  const state = { entered: false, released: false };
  const server = http.createServer(async (request, reply) => {
    state.entered = true;
    for (var attempt = 0; !state.released && attempt < 100; attempt = attempt + 1) {
      await sleep(2);
    }
    if (!state.released) { throw "sibling task did not resume"; }
    http.end(reply, "42");
  });
  try {
    const url = `http://127.0.0.1:${http.localPort(server)}/`;
    const [served, client, sibling] = waitSync(allSettledConcurrent([
      http.dispatch(server), http.request({ url, timeoutMillis: 2000 }), release(state),
    ]));
    const response = client.value;
    return served.status === "fulfilled" && sibling.status === "fulfilled" &&
      response !== null && http.text(response) === "42";
  } finally {
    http.close(server);
  }
}
