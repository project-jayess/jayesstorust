import * as http from "jayess:http";
import { waitSync } from "jayess:async";
import { toUtf8 } from "jayess:bytes";
import { print } from "jayess:console";
import { get } from "jayess:object";
import { argv } from "jayess:process";
import { readChunkSync } from "jayess:stream";
import { replaceFirst, trim } from "jayess:string";
import { join, spawn, stdout } from "jayess:subprocess";
import { sleep } from "jayess:timers";

function executablePath() {
  for (const arg of argv()) { return arg; }
  return "";
}

async function handler(request, reply) {
  const child = spawn(executablePath(), ["--produce"], { timeoutMillis: 4000 });
  const output = stdout(child);
  if (toUtf8(readChunkSync(output, 5)) !== "skip:") { throw "unexpected producer prefix"; }
  await http.sendTextStream(reply, output, { status: 201 }, 2);
}

function serve() {
  const server = http.createServer(handler);
  print(http.localPort(server));
  waitSync(http.dispatch(server));
  http.close(server);
  return 0;
}

function main() {
  for (const arg of argv()) {
    if (arg === "--serve") { return serve(); }
    if (arg === "--produce") {
      print("skip:first");
      waitSync(sleep(80));
      print("second");
      return 0;
    }
  }
  const server = spawn(executablePath(), ["--serve"], { timeoutMillis: 6000 });
  const port = trim(toUtf8(readChunkSync(stdout(server), 64)));
  const url = replaceFirst("http://127.0.0.1:PORT/", "PORT", port);
  const response = waitSync(http.request({ url: url, timeoutMillis: 3000 }));
  const result = join(server);
  if (response.statusCode !== 201) { return 1; }
  if (trim(http.text(response)) !== "first\nsecond") { throw http.text(response); }
  if (get(response.headers, "transfer-encoding") !== "chunked") { return 3; }
  if (result.exitCode !== 0) { return 4; }
  print(42);
  return 42;
}
