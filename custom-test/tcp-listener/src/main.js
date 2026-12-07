import * as net from "jayess:net";
import { waitSync } from "jayess:async";
import { fromArray, get } from "jayess:bytes";
import { print } from "jayess:console";

async function sendScore(socket) {
  await net.write(socket, fromArray([42]));
  net.close(socket);
}

function main() {
  const state = { calls: 0 };
  const listener = net.listen("127.0.0.1", 0, (socket) => {
    state.calls = state.calls + 1;
    net.close(socket);
  }, {});
  const peer = waitSync(net.connect("127.0.0.1", net.localPort(listener)));
  const pending = net.dispatch(listener);
  if (state.calls !== 0) { return 1; }
  waitSync(pending);
  if (state.calls !== 1 || waitSync(net.read(peer)) !== null) { return 2; }
  net.close(peer);
  net.close(listener);
  try { waitSync(net.dispatch(listener)); return 3; } catch (message) {}

  const asyncListener = net.listen("127.0.0.1", 0, sendScore);
  const client = waitSync(net.connect("127.0.0.1", net.localPort(asyncListener)));
  waitSync(net.dispatch(asyncListener));
  const bytes = waitSync(net.read(client));
  if (bytes === null || get(bytes, 0) !== 42) { return 4; }
  net.close(client);
  net.close(asyncListener);
  print(42);
  return 42;
}
