import * as http from "jayess:http";
import { waitSync } from "jayess:async";
import { toUtf8 } from "jayess:bytes";
import { createDirectoriesSync, existsSync, removeRecursiveSync, writeTextSync } from "jayess:fs";
import { get } from "jayess:object";
import { argv } from "jayess:process";
import { print } from "jayess:console";
import { join, spawn, stdout } from "jayess:subprocess";
import { readChunkSync } from "jayess:stream";
import { replaceFirst, trim } from "jayess:string";

function serve() {
  const server = http.createServer(http.serveFiles("jayess-static-probe/public", { cacheControl: "max-age=42" }));
  print(http.localPort(server));
  for (const item of [1, 2, 3, 4]) { waitSync(http.dispatch(server)); }
  http.close(server);
  return 0;
}

function fetch(base, path) {
  return waitSync(http.request({ url: replaceFirst(base, "PATH", path), timeoutMillis: 2000 }));
}

function main() {
  var executable = "";
  for (const arg of argv()) {
    if (arg === "--serve") { return serve(); }
    if (executable === "") { executable = arg; }
  }
  const directory = "jayess-static-probe";
  if (existsSync(directory)) { return 1; }
  createDirectoriesSync("jayess-static-probe/public");
  writeTextSync("jayess-static-probe/public/index.html", "<p>42</p>");
  writeTextSync("jayess-static-probe/public/two words.txt", "42");
  writeTextSync("jayess-static-probe/private.txt", "outside root");
  const child = spawn(executable, ["--serve"], { timeoutMillis: 6000 });
  const port = trim(toUtf8(readChunkSync(stdout(child), 64)));
  const base = replaceFirst("http://127.0.0.1:PORT/PATH", "PORT", port);
  const index = fetch(base, "");
  const named = fetch(base, "two%20words.txt?extra=yes");
  const denied = fetch(base, "%2e%2e/private.txt");
  const missing = fetch(base, "missing");
  const result = join(child);
  removeRecursiveSync(directory);
  if (index.statusCode !== 200 || http.text(index) !== "<p>42</p>" ||
      get(index.headers, "content-type") !== "text/html" || get(index.headers, "cache-control") !== "max-age=42") { return 2; }
  if (named.statusCode !== 200 || http.text(named) !== "42" || denied.statusCode !== 400 ||
      missing.statusCode !== 404 || result.exitCode !== 0) { return 3; }
  print(42);
  return 42;
}
