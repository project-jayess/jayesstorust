import * as net from "jayess:net";
import * as map from "jayess:collections/map";
import * as set from "jayess:collections/set";
import { waitSync } from "jayess:async";
import { fromArray, get } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const listener = net.bind("127.0.0.1", 0);
  const registry = map.fromEntries([["listener", listener]]);
  const savedListener = map.get(registry, "listener");
  if (!net.isPollingListener(savedListener) || savedListener !== listener) { return 1; }

  const client = waitSync(net.connect("127.0.0.1", net.localPort(savedListener), { timeoutMillis: 1000 }));
  const peer = waitSync(net.accept(savedListener));
  map.set(registry, client, peer);
  const savedPeer = map.get(registry, client);
  if (!net.isSocket(savedPeer) || savedPeer !== peer || map.has(registry, peer)) { return 2; }

  const endpoints = set.fromValues([listener, savedListener, client, peer, savedPeer]);
  if (set.size(endpoints) !== 3 || !set.deleteValue(endpoints, savedPeer) || set.has(endpoints, peer)) { return 3; }
  waitSync(net.write(client, fromArray([42])));
  const message = waitSync(net.read(savedPeer));
  if (message === null || get(message, 0) !== 42) { return 4; }
  net.close(savedPeer);
  net.close(client);
  net.close(savedListener);
  print(42);
  return 42;
}
