import * as http from "jayess:http";
import * as net from "jayess:net";
import { waitSync } from "jayess:async";
import { concat, fromUtf8, toUtf8 } from "jayess:bytes";
import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";
import { endsWith, includes } from "jayess:string";

function* prepare(reply) {
  try {
    return { reply: reply };
  } finally {
    yield 1;
    http.setHeader(reply, "X-From-Cleanup", "yes");
  }
}

function respond(request, reply) {
  const iterator = prepare(reply);
  next(iterator);
  const pending = completion(iterator, { reply: reply });
  if (pending.done || pending.value !== null) { throw "reply completed early"; }
  next(iterator);
  const result = completion(iterator, { reply: reply });
  const saved = result.value;
  if (!result.done || saved === null || saved.reply !== reply) { throw "reply identity lost"; }
  http.sendText(saved.reply, "42");
}

function main() {
  const server = http.createServer(respond);
  const socket = waitSync(net.connect("127.0.0.1", http.localPort(server)));
  waitSync(net.write(socket, fromUtf8("GET / HTTP/1.0\r\n\r\n")));
  waitSync(http.dispatch(server));
  var response = fromUtf8("");
  while (true) {
    const chunk = waitSync(net.read(socket));
    if (chunk === null) { break; }
    response = concat(response, chunk);
  }
  net.close(socket);
  http.close(server);
  const text = toUtf8(response);
  if (!includes(text, "x-from-cleanup: yes\r\n") || !endsWith(text, "\r\n\r\n42")) { return 1; }
  print(42);
  return 42;
}
