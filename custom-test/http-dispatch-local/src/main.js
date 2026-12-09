import { allSettledConcurrent, cancel, createCancellationToken, timeout, waitSync, withCancellation } from "jayess:async";
import { print } from "jayess:console";
import * as http from "jayess:http";
import { sleep } from "jayess:timers";

function handler(request, reply) {
  http.end(reply, "42");
}

async function requestLater(options) {
  await sleep(5);
  return await http.request(options);
}

async function closeLater(alias) {
  await sleep(5);
  http.close(alias);
}

async function cancelLater(token) {
  await sleep(5);
  cancel(token, "stop waiting");
}

function checkCutoffs(server) {
  const expired = waitSync(allSettledConcurrent([timeout(http.dispatch(server), 25)]))[0];
  if (expired.reason !== "Jayess async operation timed out") { return false; }
  const token = createCancellationToken();
  const [stopped, cancelled] = waitSync(allSettledConcurrent([
    withCancellation(http.dispatch(server), token), cancelLater(token),
  ]));
  return stopped.reason === "stop waiting" && cancelled.status === "fulfilled";
}

function main() {
  const server = http.createServer(handler);
  const options = { url: `http://127.0.0.1:${http.localPort(server)}/`, timeoutMillis: 2000 };
  if (!checkCutoffs(server)) { return 1; }

  const [served, received] = waitSync(allSettledConcurrent([http.dispatch(server), requestLater(options)]));
  const response = received.value;
  if (served.status !== "fulfilled" || response === null || http.text(response) !== "42") { return 2; }

  const [dispatch, closed] = waitSync(allSettledConcurrent([http.dispatch(server), closeLater(server)]));
  if (dispatch.reason !== "http.dispatch: server is closed" || closed.status !== "fulfilled") { return 3; }
  if (http.state(server) !== "closed") { return 4; }
  print(42);
  return 42;
}
