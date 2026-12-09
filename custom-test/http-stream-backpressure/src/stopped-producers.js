import { allSettledConcurrent, cancel, createCancellationToken, spawn, timeout, waitSync, withCancellation } from "jayess:async";
import * as http from "jayess:http";
import { close } from "jayess:net";
import { endsWith, repeat } from "jayess:string";
import { sleep } from "jayess:timers";
import { drainResponse, largeChunkSize, openResponse, readLead } from "./wire.js";

async function produce(path, state) {
  if (path === "/disconnect") {
    state.disconnectPulls = state.disconnectPulls + 1;
    if (state.disconnectPulls === 1) { return "lead"; }
    if (state.disconnectPulls === 2) { return repeat("a", largeChunkSize()); }
    return null;
  }
  state.cancelPulls = state.cancelPulls + 1;
  if (state.cancelPulls === 1) { return "lead"; }
  for (var attempt = 0; !state.release && attempt < 200; attempt = attempt + 1) { await sleep(5); }
  state.resumed = true;
  return null;
}

async function readResponse(port, path) {
  const socket = await openResponse(port, path);
  try {
    const lead = await readLead(socket);
    if (path === "/disconnect") { return true; }
    const result = await drainResponse(socket, lead);
    return endsWith(result.tail, "\r\n4\r\nlead\r\n0\r\n\r\n");
  } finally {
    close(socket);
  }
}

async function cancelDispatch(state, stop) {
  while (state.cancelPulls < 2) { await sleep(5); }
  cancel(stop, "dispatch stopped");
}

export function checkStoppedProducers() {
  const state = { disconnectPulls: 0, cancelPulls: 0, release: false, resumed: false };
  const stop = createCancellationToken();
  const server = http.createServer(async (request, reply) => {
    const path = http.pathname(request);
    await http.sendTextStream(reply, () => produce(path, state));
  });
  try {
    const port = http.localPort(server);
    const stoppedClient = spawn(readResponse, [port, "/cancel"]);
    const [dispatch, stopped] = waitSync(allSettledConcurrent([
      timeout(withCancellation(http.dispatch(server), stop), 6000),
      timeout(stoppedClient, 7000), timeout(cancelDispatch(state, stop), 4000),
    ]));
    if (dispatch.reason !== "dispatch stopped") { throw dispatch.reason ?? "dispatch did not reject on cancellation"; }
    if (stopped.value !== true) { throw stopped.reason ?? "cancelled producer left an incomplete response"; }
    state.release = true;

    const disconnected = spawn(readResponse, [port, "/disconnect"]);
    const [served, closed] = waitSync(allSettledConcurrent([
      timeout(http.dispatch(server), 6000), timeout(disconnected, 7000),
    ]));
    if (served.status !== "fulfilled" || closed.value !== true || state.disconnectPulls > 2 ||
        state.cancelPulls !== 2 || state.resumed) {
      throw served.reason ?? closed.reason ?? "a stopped producer was pulled again";
    }
  } finally {
    http.close(server);
  }
}
