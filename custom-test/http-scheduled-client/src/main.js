import { cancel, createCancellationToken, waitSync } from "jayess:async";
import { print } from "jayess:console";
import * as http from "jayess:http";
import { setTimeout, sleep } from "jayess:timers";

async function handler(request, reply) {
  const state = { sent: false };
  await http.sendTextStream(reply, async () => {
    await sleep(5);
    if (state.sent) { return null; }
    state.sent = true;
    return "42";
  });
}

function serve(server) {
  waitSync(http.dispatch(server));
}

function stop(token) {
  cancel(token, "scheduled cancellation");
}

function main() {
  const server = http.createServer(handler);
  const url = `http://127.0.0.1:${http.localPort(server)}/`;
  const options = { url, timeoutMillis: 2000 };

  setTimeout(serve, 0, [server]);
  if (http.text(waitSync(http.request(options))) !== "42") { return 1; }

  setTimeout(serve, 0, [server]);
  if (http.text(waitSync(http.requestWithTimeout(options, 1500))) !== "42") { return 2; }

  const token = createCancellationToken();
  setTimeout(stop, 20, [token]);
  try {
    waitSync(http.requestWithCancellation(options, token));
    return 3;
  } catch (message) {
    if (message !== "http.requestWithCancellation: scheduled cancellation") { return 4; }
  } finally {
    http.close(server);
  }
  print(42);
  return 42;
}
