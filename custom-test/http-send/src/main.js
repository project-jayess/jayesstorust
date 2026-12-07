import * as http from "jayess:http";
import { waitSync } from "jayess:async";
import { toUtf8 } from "jayess:bytes";
import { existsSync, removeSync, writeTextSync } from "jayess:fs";
import { get } from "jayess:object";
import { argv } from "jayess:process";
import { print } from "jayess:console";
import { join, spawn, stdout } from "jayess:subprocess";
import { readChunkSync } from "jayess:stream";
import { replaceFirst, trim } from "jayess:string";

function handler(request, reply) {
  const path = http.pathname(request);
  if (path === "/file") { http.sendFile(reply, "jayess-http-send.json"); return; }
  if (path === "/redirect") {
    try { http.redirect(reply, "/wrong", 200); } catch (message) {}
    http.redirect(reply, "/file", 307);
    return;
  }
  http.notFound(reply);
}

function serve() {
  const server = http.createServer(handler);
  print(http.localPort(server));
  waitSync(http.dispatch(server));
  waitSync(http.dispatch(server));
  waitSync(http.dispatch(server));
  http.close(server);
  return 0;
}

function fetch(port, path) {
  const base = replaceFirst("http://127.0.0.1:PORT/PATH", "PORT", port);
  return waitSync(http.request({ url: replaceFirst(base, "PATH", path), timeoutMillis: 2000 }));
}

function main() {
  var executable = "";
  for (const arg of argv()) {
    if (arg === "--serve") { return serve(); }
    if (executable === "") { executable = arg; }
  }
  const filename = "jayess-http-send.json";
  if (existsSync(filename)) { return 1; }
  writeTextSync(filename, "{\"score\":42}");
  const child = spawn(executable, ["--serve"], { timeoutMillis: 5000 });
  const port = trim(toUtf8(readChunkSync(stdout(child), 64)));
  const redirect = fetch(port, "redirect");
  const file = fetch(port, "file");
  const missing = fetch(port, "missing");
  const result = join(child);
  removeSync(filename);
  if (redirect.statusCode !== 307 || get(redirect.headers, "location") !== "/file" || http.text(redirect) !== "") { return 2; }
  if (file.statusCode !== 200 || get(file.headers, "content-type") !== "application/json" || http.text(file) !== "{\"score\":42}") { return 3; }
  if (missing.statusCode !== 404 || http.text(missing) !== "Not Found" || result.exitCode !== 0) { return 4; }
  print(42);
  return 42;
}
