import { allSettledConcurrent, cancel, createCancellationToken, spawn, timeout, waitSync, whenCancelled } from "jayess:async";
import { print } from "jayess:console";
import * as http from "jayess:http";
import { repeat } from "jayess:string";
import { exchange, responseSize } from "./client.js";
import { checkCancellation } from "./cancellation.js";

function handler(request, reply) {
  if (http.bodyText(request, { maxBytes: 2 }) !== "42") { throw "wrong request body"; }
  http.end(reply, repeat("a", responseSize()));
}

async function release(ready, permit, expected) {
  if ((await whenCancelled(ready)) !== expected) { throw "unexpected transport state"; }
  cancel(permit, "ready");
}

function main() {
  const server = http.createServer(handler, { maxBodyBytes: 2 });
  try {
    if (!checkCancellation(server)) { return 2; }
    const waitingForBody = createCancellationToken();
    const upload = createCancellationToken();
    const waitingForDrain = createCancellationToken();
    const drain = createCancellationToken();
    const client = spawn(exchange, [http.localPort(server), waitingForBody, upload, waitingForDrain, drain]);
    const [served, received, sent, drained] = waitSync(allSettledConcurrent([
      timeout(http.dispatch(server), 8000), client,
      timeout(release(waitingForBody, upload, "reading"), 7000),
      timeout(release(waitingForDrain, drain, "writing"), 7000),
    ]));
    if (served.status !== "fulfilled" || received.value !== responseSize() ||
        sent.status !== "fulfilled" || drained.status !== "fulfilled") {
      print(received.reason ?? served.reason ?? "transport did not complete");
      return 1;
    }
    print(42);
    return 42;
  } finally {
    http.close(server);
  }
}
