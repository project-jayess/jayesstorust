import * as net from "jayess:net";
import { cancel, createCancellationToken, waitSync } from "jayess:async";
import { fromArray, get } from "jayess:bytes";
import * as thread from "jayess:thread";
import { print } from "jayess:console";

function cancelSoon(token) {
  thread.sleep(50);
  cancel(token, "read cancelled");
  return 0;
}

function main() {
  const listener = net.bind("127.0.0.1", 0);
  const client = waitSync(net.connect("127.0.0.1", net.localPort(listener)));
  const peer = waitSync(net.accept(listener));
  const delayed = createCancellationToken();
  const worker = thread.spawn(cancelSoon, [delayed]);
  try { waitSync(net.readWithCancellation(client, delayed)); return 1; } catch (message) {
    if (message !== "net.readWithCancellation: read cancelled") { return 2; }
  }
  thread.join(worker);
  const cancelled = createCancellationToken();
  cancel(cancelled, "skip write");
  try { waitSync(net.writeWithCancellation(peer, fromArray([0]), cancelled)); return 3; } catch (message) {
    if (message !== "net.writeWithCancellation: skip write") { return 4; }
  }
  const active = createCancellationToken();
  waitSync(net.writeWithCancellation(peer, fromArray([42]), active));
  const data = waitSync(net.read(client));
  if (data === null || get(data, 0) !== 42) { return 5; }
  waitSync(net.write(client, fromArray([24])));
  const reply = waitSync(net.readWithCancellation(peer, active));
  if (reply === null || get(reply, 0) !== 24) { return 6; }
  net.close(peer);
  if (waitSync(net.readWithCancellation(client, active)) !== null) { return 7; }
  net.close(client);
  net.close(listener);
  print(42);
  return 42;
}
