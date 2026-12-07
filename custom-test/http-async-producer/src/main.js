import { waitSync } from "jayess:async";
import { fromUtf8, toUtf8 } from "jayess:bytes";
import { print } from "jayess:console";
import * as http from "jayess:http";
import { argv } from "jayess:process";
import { readChunkSync } from "jayess:stream";
import { replaceFirst, trim } from "jayess:string";
import { join, spawn, stdout } from "jayess:subprocess";
import { setTimeout, sleep } from "jayess:timers";

async function nextBytes(state) {
  await sleep(0);
  state.step = state.step + 1;
  if (state.step === 1) { return fromUtf8("bytes"); }
  return null;
}

async function handler(request, reply) {
  const state = { step: 0 };
  if (http.pathname(request) === "/bytes") {
    await http.sendBytesStream(reply, () => nextBytes(state));
    return;
  }
  setTimeout(() => { state.step = state.step + 1; }, 0);
  http.write(reply, "prefix:");
  await http.sendTextStream(reply, async () => {
    await sleep(0);
    state.step = state.step + 1;
    if (state.step === 2) { return ""; }
    if (state.step === 3) { return "é"; }
    if (state.step === 4) { return "42"; }
    return null;
  }, {}, 1);
  if (state.step !== 0) { throw "producer ran before dispatch read the body"; }
}

function serve() {
  const server = http.createServer(handler);
  print(http.localPort(server));
  waitSync(http.dispatch(server));
  waitSync(http.dispatch(server));
  http.close(server);
  return 0;
}

function main() {
  var executable = "";
  for (const arg of argv()) {
    if (arg === "--serve") { return serve(); }
    if (executable === "") { executable = arg; }
  }
  const child = spawn(executable, ["--serve"], { timeoutMillis: 6000 });
  const port = trim(toUtf8(readChunkSync(stdout(child), 64)));
  const base = replaceFirst("http://127.0.0.1:PORT/PATH", "PORT", port);
  const text = waitSync(http.request({ url: replaceFirst(base, "PATH", ""), timeoutMillis: 2000 }));
  const bytes = waitSync(http.request({ url: replaceFirst(base, "PATH", "bytes"), timeoutMillis: 2000 }));
  const result = join(child);
  if (result.exitCode !== 0 || http.text(text) !== "prefix:é42" || http.text(bytes) !== "bytes") { return 1; }
  print(42);
  return 42;
}
