import * as net from "jayess:net";
import * as timers from "jayess:timers";
import { waitSync } from "jayess:async";
import { fromArray, get } from "jayess:bytes";
import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";

function* finish(listener) {
  try {
    return listener;
  } finally {
    yield 1;
  }
}

function main() {
  const listener = net.listen("127.0.0.1", 0, (socket) => {
    waitSync(net.write(socket, fromArray([42])));
    net.close(socket);
  }, { scheduled: true });
  const iterator = finish(listener);
  next(iterator);
  const pending = completion(iterator, listener);
  if (pending.done || pending.value !== null) { return 1; }
  next(iterator);
  const done = completion(iterator, listener);
  const saved = done.value;
  if (!done.done || saved === null || saved !== listener) { return 2; }

  const socket = waitSync(net.connect("127.0.0.1", net.localPort(saved)));
  if (!timers.runNext()) { return 3; }
  const data = waitSync(net.read(socket));
  net.close(socket);
  net.close(saved);
  if (data === null || get(data, 0) !== 42 || timers.runNext()) { return 4; }
  print(42);
  return 42;
}
