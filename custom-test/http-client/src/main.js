import * as http from "jayess:http";
import * as net from "jayess:net";
import { cancel, createCancellationToken, waitSync } from "jayess:async";
import * as thread from "jayess:thread";
import { fromUtf8, toUtf8, equals } from "jayess:bytes";
import { argv } from "jayess:process";
import { print } from "jayess:console";
import { get } from "jayess:object";
import { get as jsonGet, asNumber } from "jayess:json";
import { join, spawn, stdout } from "jayess:subprocess";
import { readChunkSync } from "jayess:stream";
import { replaceFirst, trim } from "jayess:string";

function serve(stall) {
  const listener = net.bind("127.0.0.1", 0);
  print(net.localPort(listener));
  const socket = waitSync(net.accept(listener));
  waitSync(net.read(socket));
  if (stall) {
    thread.sleep(200);
  } else {
    waitSync(net.write(socket, fromUtf8("HTTP/1.1 418 Teapot\r\nContent-Type: application/json\r\nTransfer-Encoding: chunked\r\nConnection: close\r\n\r\nc\r\n{\"score\":42}\r\n0\r\n\r\n")));
  }
  net.close(socket);
  net.close(listener);
  return 0;
}

function cancelSoon(token) {
  thread.sleep(30);
  cancel(token, "stop request");
  return 0;
}

function endpoint(child) {
  const port = trim(toUtf8(readChunkSync(stdout(child), 64)));
  return replaceFirst("http://127.0.0.1:PORT/test", "PORT", port);
}

function main() {
  var executable = "";
  for (const arg of argv()) {
    if (arg === "--server") { return serve(false); }
    if (arg === "--stall") { return serve(true); }
    if (executable === "") { executable = arg; }
  }
  const child = spawn(executable, ["--server"], { timeoutMillis: 5000 });
  const url = endpoint(child);
  const active = createCancellationToken();
  const response = waitSync(http.requestWithTimeoutAndCancellation({ url: url, headers: { Accept: "application/json" } }, 3000, active));
  if (response.statusCode !== 418 || get(response.headers, "content-type") !== "application/json") { return 1; }
  if (http.text(response) !== http.jsonBody({ score: 42 }) || !equals(http.bytes(response), fromUtf8("{\"score\":42}"))) { return 2; }
  const score = jsonGet(http.json(response), "score");
  const result = join(child);
  if (score === null || asNumber(score) !== 42 || result.exitCode !== 0) { return 3; }
  const plain = spawn(executable, ["--server"], { timeoutMillis: 5000 });
  const plainResponse = waitSync(http.request({ url: endpoint(plain), timeoutMillis: 3000 }));
  join(plain);
  if (plainResponse.statusCode !== 418) { return 8; }
  try { waitSync(http.requestWithTimeout({ url: url }, 0)); return 4; } catch (message) {
    if (message !== "http.requestWithTimeout: request timed out") { return 5; }
  }
  const stalled = spawn(executable, ["--stall"], { timeoutMillis: 2000 });
  const stalledUrl = endpoint(stalled);
  const worker = thread.spawn(cancelSoon, [active]);
  try { waitSync(http.requestWithCancellation({ url: stalledUrl, timeoutMillis: 1000 }, active)); return 6; } catch (message) {
    if (message !== "http.requestWithCancellation: stop request") { return 7; }
  }
  thread.join(worker);
  join(stalled);
  print(42);
  return 42;
}
