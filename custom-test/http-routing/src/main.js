import * as http from "jayess:http";
import { waitSync } from "jayess:async";
import { toUtf8 } from "jayess:bytes";
import { get } from "jayess:object";
import { argv } from "jayess:process";
import { print } from "jayess:console";
import { join, spawn, stdout } from "jayess:subprocess";
import { readChunkSync } from "jayess:stream";
import { replaceFirst, trim } from "jayess:string";

async function score(request, response) {
  const id = get(http.params(request), "id");
  if (id === null || http.queryParam(request, "extra") !== "yes") { http.notFound(response); return; }
  http.sendText(response, id);
}

async function mark(request, response) {
  http.setHeader(response, "X-First", "yes");
  return 1;
}

function serve() {
  try { http.route("GET", "/:id/:id", score); return 1; } catch (message) {}
  const routes = http.router([
    http.route("GET", "/items/:id", score),
    http.route("GET", "/items/42", (request, response) => { http.sendText(response, "second"); }),
  ]);
  const server = http.createServer(http.compose([
    mark,
    (request, response) => {
      const matched = http.match(routes, request);
      if (matched !== null && matched.path !== "/items/:id") { http.setStatus(response, 500); return; }
      http.handle(routes, request, response);
    },
    (request, response) => { throw "handler ran after response ended"; }
  ]));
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
  const url = replaceFirst("http://127.0.0.1:PORT/items/42?extra=yes", "PORT", port);
  const found = waitSync(http.request({ url: url, timeoutMillis: 2000 }));
  const missing = waitSync(http.request({ url: url, method: "POST", timeoutMillis: 2000 }));
  const result = join(child);
  if (found.statusCode !== 200 || http.text(found) !== "42" || get(found.headers, "x-first") !== "yes" ||
      missing.statusCode !== 404 || result.exitCode !== 0) { return 2; }
  print(42);
  return 42;
}
