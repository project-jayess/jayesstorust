import { allSettledConcurrent, cancel, createCancellationToken, waitSync } from "jayess:async";
import { print } from "jayess:console";
import * as http from "jayess:http";
import { handler } from "./producer.js";

async function serveBoth(server) {
  await http.dispatch(server);
  await http.dispatch(server);
}

function responses(options, server) {
  const [first, second, served] = waitSync(allSettledConcurrent([
    http.request(options),
    http.requestWithTimeout(options, 3000),
    serveBoth(server),
  ]));
  const plain = first.value;
  const timed = second.value;
  return served.status === "fulfilled" && plain !== null && timed !== null &&
    http.text(plain) === "42" && http.text(timed) === "42";
}

function checkCancellation(options) {
  const token = createCancellationToken();
  const stop = async () => { cancel(token, "sibling cancelled"); };
  const [request, sibling] = waitSync(allSettledConcurrent([
    http.requestWithCancellation(options, token),
    stop(),
  ]));
  return sibling.status === "fulfilled" && request.status === "rejected" &&
    request.reason === "http.requestWithCancellation: sibling cancelled";
}

function main() {
  const server = http.createServer(handler);
  const options = { url: `http://127.0.0.1:${http.localPort(server)}/`, timeoutMillis: 3000 };
  try {
    if (!responses(options, server) || !checkCancellation(options)) { return 1; }
    print(42);
    return 42;
  } finally {
    http.close(server);
  }
}
