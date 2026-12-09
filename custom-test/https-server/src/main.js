import * as http from "jayess:http";
import { waitSync } from "jayess:async";
import { argv } from "jayess:process";
import { readTextSync } from "jayess:fs";
import { print } from "jayess:console";
import { toUtf8 } from "jayess:bytes";
import { get } from "jayess:object";
import { join, spawn, stdout } from "jayess:subprocess";
import { readChunkSync } from "jayess:stream";
import { replaceFirst, trim } from "jayess:string";

async function reply(request, response) {
  if (request.url === "/stream") {
    await http.sendTextStream(response, "42", {}, 1);
    return;
  }
  http.sendText(response, "42");
}

function serve(certPath, keyPath) {
  const certificate = readTextSync(certPath);
  try {
    http.createServer(reply, { tls: { certificate: certificate, privateKey: "bad key" } });
    return 1;
  } catch (message) {}
  const tls = { certificate: certificate, privateKey: readTextSync(keyPath) };
  const server = http.createServer(reply, { tls: tls });
  print(http.localPort(server));
  waitSync(http.dispatch(server));
  waitSync(http.dispatch(server));
  http.close(server);
  return 0;
}

function argument(position) {
  var index = 0;
  for (const value of argv()) {
    if (position === index) { return value; }
    index = index + 1;
  }
  return "";
}

function main() {
  const cert = argument(1);
  const key = argument(2);
  const ca = argument(3);
  if (argument(4) === "--serve") { return serve(cert, key); }
  if (cert === "" || key === "" || ca === "") { print("Pass the certificate, private key, and CA paths."); return 2; }
  const child = spawn(argument(0), [cert, key, ca, "--serve"], { timeoutMillis: 6000 });
  const port = trim(toUtf8(readChunkSync(stdout(child), 64)));
  const url = replaceFirst("https://127.0.0.1:PORT/", "PORT", port);
  const tls = { trustAnchors: [readTextSync(ca)] };
  const response = waitSync(http.request({ url, tls, timeoutMillis: 3000 }));
  const streamed = waitSync(http.request({ url: `${url}stream`, tls, timeoutMillis: 3000 }));
  const stopped = join(child);
  if (response.statusCode !== 200 || http.text(response) !== "42" || stopped.exitCode !== 0) { return 3; }
  if (streamed.statusCode !== 200 || http.text(streamed) !== "42" ||
      get(streamed.headers, "transfer-encoding") !== "chunked") { return 4; }
  print(42);
  return 42;
}
