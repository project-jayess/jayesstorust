import * as http from "jayess:http";
import * as cookie from "jayess:cookie";
import { waitSync } from "jayess:async";
import { fromUtf8, toUtf8 } from "jayess:bytes";
import { argv } from "jayess:process";
import { print } from "jayess:console";
import { get } from "jayess:object";
import { join, spawn, stdout } from "jayess:subprocess";
import { readChunkSync } from "jayess:stream";
import { replaceFirst, trim } from "jayess:string";

async function handler(request, response) {
  const format = http.header(request, "x-format");
  if (format === "json") {
    try { http.sendText(response, "wrong", { status: 202, headers: { "bad name": "invalid" } }); } catch (message) {}
    http.sendJson(response, { score: 42 }, { headers: { "X-Probe": "json" } });
    return;
  }
  if (format === "bytes") {
    http.sendBytes(response, fromUtf8("42"), { status: 202, contentType: "text/custom" });
    return;
  }
  if (http.method(request) !== "POST" || http.url(request) !== "/probe?q=1&q=%34%32" ||
      http.path(request) !== http.url(request) || http.pathname(request) !== "/probe" ||
      http.header(request, "X-PROBE") !== "yes" || get(http.headers(request), "x-probe") !== "yes" ||
      http.queryParam(request, "q") !== "42" || get(http.query(request), "q") !== "42" ||
      http.bodyText(request, { maxBytes: 5 }) !== "input" ||
      toUtf8(http.bodyBytes(request)) !== "input" || toUtf8(http.collectBody(request, {})) !== "input" ||
      cookie.get(request, "score") !== "42" || cookie.get(request, "missing") !== null) {
    http.setStatus(response, 400);
    http.end(response);
    return;
  }
  try {
    http.bodyBytes(request, { maxBytes: 4 });
    http.setStatus(response, 400);
    return;
  } catch (message) {}
  http.setStatus(response, 201);
  http.setHeader(response, "Content-Type", "text/plain");
  cookie.set(response, "score", "42", { path: "/", httpOnly: true });
  http.write(response, "score=");
  http.end(response, "42");
}

function serve() {
  const server = http.createServer(handler, { maxBodyBytes: 5 });
  print(http.localPort(server));
  waitSync(http.dispatch(server));
  waitSync(http.dispatch(server));
  waitSync(http.dispatch(server));
  waitSync(http.dispatch(server));
  http.close(server);
  try { waitSync(http.dispatch(server)); return 1; } catch (message) {}
  return 0;
}

function main() {
  var executable = "";
  for (const arg of argv()) {
    if (arg === "--serve") { return serve(); }
    if (executable === "") { executable = arg; }
  }
  const child = spawn(executable, ["--serve"], { timeoutMillis: 5000 });
  const port = trim(toUtf8(readChunkSync(stdout(child), 64)));
  const url = replaceFirst("http://127.0.0.1:PORT/probe?q=1&q=%34%32", "PORT", port);
  const headers = { "X-Probe": "yes", Cookie: "score=0; score=42" };
  const response = waitSync(http.request({ url: url, method: "POST", headers: headers, body: "input", timeoutMillis: 2000 }));
  if (response.statusCode !== 201 || http.text(response) !== "score=42" ||
      get(response.headers, "content-type") !== "text/plain" ||
      get(response.headers, "set-cookie") !== "score=42; Path=/; HttpOnly") { return 2; }
  const oversized = waitSync(http.request({ url: url, method: "POST", body: "too large", timeoutMillis: 2000 }));
  const json = waitSync(http.request({ url: url, headers: { "X-Format": "json" }, timeoutMillis: 2000 }));
  if (json.statusCode !== 200 || http.text(json) !== "{\"score\":42}" ||
      get(json.headers, "content-type") !== "application/json" || get(json.headers, "x-probe") !== "json") { return 4; }
  const bytes = waitSync(http.request({ url: url, headers: { "X-Format": "bytes" }, timeoutMillis: 2000 }));
  if (bytes.statusCode !== 202 || http.text(bytes) !== "42" || get(bytes.headers, "content-type") !== "text/custom") { return 5; }
  const result = join(child);
  if (oversized.statusCode !== 413 || result.exitCode !== 0) { return 3; }
  print(42);
  return 42;
}
