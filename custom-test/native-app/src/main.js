import { waitSync } from "jayess:async";
import { fromArray, get, length } from "jayess:bytes";
import { print } from "jayess:console";
import { existsSync, removeSync } from "jayess:fs";
import * as net from "jayess:net";
import { join } from "jayess:path";
import { argv } from "jayess:process";
import { v4 } from "jayess:uuid";
import { processFile, serve } from "./request.js";

async function exchange(executable, path) {
  const listener = net.bind("127.0.0.1", 0);
  const client = await net.connect("127.0.0.1", net.localPort(listener), { timeoutMillis: 1000 });
  const server = await net.accept(listener);
  net.close(listener);
  try {
    await net.write(client, fromArray([21]));
    await serve(server, executable, path);
    const reply = await net.read(client);
    if (reply === null || length(reply) !== 1 || get(reply, 0) !== 42) { return 3; }
    print(42);
    return 42;
  } finally {
    net.close(server);
    net.close(client);
    if (existsSync(path)) { removeSync(path); }
  }
}

function main() {
  var executable = "";
  var mode = "";
  var path = "";
  for (const arg of argv()) {
    if (executable === "") { executable = arg; }
    else if (mode === "") { mode = arg; }
    else { path = arg; }
  }
  if (mode === "--child" && path !== "") { return processFile(path); }
  if (mode !== "--scratch" || path === "") { throw "usage: native-app --scratch <directory>"; }
  return waitSync(exchange(executable, join(path, `jayess-${v4()}.bin`)));
}
