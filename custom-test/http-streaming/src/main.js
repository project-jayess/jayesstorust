import * as http from "jayess:http";
import * as stream from "jayess:stream";
import { waitSync } from "jayess:async";
import { fromUtf8, toUtf8 } from "jayess:bytes";
import { existsSync, removeSync, writeTextSync } from "jayess:fs";
import { get } from "jayess:object";
import { argv } from "jayess:process";
import { print } from "jayess:console";
import { join, spawn, stdout } from "jayess:subprocess";
import { replaceFirst, trim } from "jayess:string";

async function handler(request, response) {
  const path = http.pathname(request);
  if (path === "/string") {
    await http.sendTextStream(response, "é🐈42", {}, 1);
    return;
  }
  if (path === "/buffer") {
    await http.sendBytesStream(response, fromUtf8("buffer42"), {}, 2);
    return;
  }
  const file = stream.openReadSync("jayess-http-stream.txt");
  if (path === "/text") {
    try {
      await http.sendTextStream(response, file, {}, 0);
      throw "invalid chunk size was accepted";
    } catch (message) {
      if (message !== "http.sendTextStream: expected a positive whole chunk size in range") { throw message; }
    }
    http.write(response, "prefix:");
    await http.sendTextStream(response, file, { status: 201 }, 1);
  } else {
    await http.sendBytesStream(response, file);
  }
  try {
    stream.readChunkSync(file, 1);
    throw "stream ownership was not transferred";
  } catch (message) {
    if (message !== "stream.readChunkSync: stream is closed") { throw message; }
  }
}

function serve() {
  const server = http.createServer(handler);
  print(http.localPort(server));
  for (const index of [1, 2, 3, 4]) {
    waitSync(http.dispatch(server));
  }
  http.close(server);
  return 0;
}

function main() {
  var executable = "";
  for (const arg of argv()) {
    if (arg === "--serve") { return serve(); }
    if (executable === "") { executable = arg; }
  }
  const filename = "jayess-http-stream.txt";
  if (existsSync(filename)) { return 1; }
  writeTextSync(filename, "é🐈42");
  const child = spawn(executable, ["--serve"], { timeoutMillis: 6000 });
  const port = trim(toUtf8(stream.readChunkSync(stdout(child), 64)));
  const base = replaceFirst("http://127.0.0.1:PORT/PATH", "PORT", port);
  const first = waitSync(http.request({ url: replaceFirst(base, "PATH", "text"), timeoutMillis: 2000 }));
  const second = waitSync(http.request({ url: replaceFirst(base, "PATH", "bytes"), timeoutMillis: 2000 }));
  const string = waitSync(http.request({ url: replaceFirst(base, "PATH", "string"), timeoutMillis: 2000 }));
  const buffer = waitSync(http.request({ url: replaceFirst(base, "PATH", "buffer"), timeoutMillis: 2000 }));
  const result = join(child);
  removeSync(filename);
  if (first.statusCode !== 201 || http.text(first) !== "prefix:é🐈42" ||
      get(first.headers, "transfer-encoding") !== "chunked") { return 2; }
  if (http.text(second) !== "é🐈42" || get(second.headers, "content-type") !== "application/octet-stream" ||
      result.exitCode !== 0) { return 3; }
  if (http.text(string) !== "é🐈42" || http.text(buffer) !== "buffer42" ||
      get(buffer.headers, "transfer-encoding") !== "chunked") { return 4; }
  print(42);
  return 42;
}
