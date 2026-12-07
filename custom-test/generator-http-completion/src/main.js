import * as http from "jayess:http";
import * as net from "jayess:net";
import { waitSync } from "jayess:async";
import { concat, fromUtf8, toUtf8 } from "jayess:bytes";
import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";
import { endsWith } from "jayess:string";

function* finish(server) {
  try {
    return { server: server };
  } finally {
    yield 1;
  }
}

function main() {
  const server = http.createServer((request, reply) => { http.sendText(reply, "42"); });
  const iterator = finish(server);
  next(iterator);
  const pending = completion(iterator, { server: server });
  if (pending.done || pending.value !== null) { return 1; }
  next(iterator);
  const result = completion(iterator, { server: server });
  const saved = result.value;
  if (!result.done || saved === null || saved.server !== server) { return 2; }

  const socket = waitSync(net.connect("127.0.0.1", http.localPort(saved.server)));
  waitSync(net.write(socket, fromUtf8("GET / HTTP/1.0\r\n\r\n")));
  waitSync(http.dispatch(saved.server));
  var response = fromUtf8("");
  while (true) {
    const chunk = waitSync(net.read(socket));
    if (chunk === null) { break; }
    response = concat(response, chunk);
  }
  net.close(socket);
  http.close(saved.server);
  if (!endsWith(toUtf8(response), "\r\n\r\n42")) { return 3; }
  try {
    http.localPort(server);
    return 4;
  } catch (message) {
    if (message !== "http.localPort: server is closed") { return 5; }
  }
  print(42);
  return 42;
}
