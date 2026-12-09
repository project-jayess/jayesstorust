import { allSettledConcurrent, cancel, createCancellationToken, spawn, timeout, waitSync, whenCancelled } from "jayess:async";
import * as http from "jayess:http";
import { close } from "jayess:net";
import { endsWith, includes, repeat } from "jayess:string";
import { sleep } from "jayess:timers";
import { drainResponse, largeChunkSize, openResponse, readLead } from "./wire.js";

async function nextChunk(state) {
  state.pulls = state.pulls + 1;
  if (state.pulls === 1) { return "lead"; }
  if (state.pulls === 2) {
    for (var attempt = 0; !state.received && attempt < 200; attempt = attempt + 1) { await sleep(5); }
    if (!state.received) { throw "client did not receive the first chunk"; }
    const chunk = repeat("a", largeChunkSize());
    state.large = true;
    return chunk;
  }
  if (state.pulls === 3) { return "tail"; }
  return null;
}

async function readSlowly(port, first, resume) {
  const socket = await openResponse(port, "/");
  try {
    const start = await readLead(socket);
    cancel(first, "first chunk arrived");
    await timeout(whenCancelled(resume), 5000);
    const result = await drainResponse(socket, start);
    return includes(start, "\r\n6\r\nprefix\r\n") && result.bytes > largeChunkSize() &&
      endsWith(result.tail, "4\r\ntail\r\n0\r\n\r\n");
  } finally {
    close(socket);
  }
}

async function releaseReader(state, first, resume) {
  await whenCancelled(first);
  state.received = true;
  while (!state.large) { await sleep(5); }
  await sleep(60);
  const paused = state.pulls === 2;
  cancel(resume, "resume reading");
  return paused;
}

export function checkSlowReader() {
  const state = { pulls: 0, received: false, large: false };
  const first = createCancellationToken();
  const resume = createCancellationToken();
  const server = http.createServer(async (request, reply) => {
    http.write(reply, "prefix");
    await http.sendTextStream(reply, () => nextChunk(state));
  });
  try {
    const client = spawn(readSlowly, [http.localPort(server), first, resume]);
    const [dispatch, received, released] = waitSync(allSettledConcurrent([
      timeout(http.dispatch(server), 7000), timeout(client, 7000), timeout(releaseReader(state, first, resume), 6000),
    ]));
    if (dispatch.status !== "fulfilled" || received.value !== true || released.value !== true || state.pulls !== 4) {
      const reason = dispatch.reason ?? received.reason ?? released.reason ?? "unexpected response or pull count";
      throw `slow reader: ${reason}`;
    }
  } finally {
    http.close(server);
  }
}
