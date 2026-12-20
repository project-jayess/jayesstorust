import * as net from "jayess:net";
import { waitSync } from "jayess:async";
import { fromArray, get } from "jayess:bytes";
import { print } from "jayess:console";

async function exchange(client, server) {
  await net.write(client, fromArray([42]));
  const request = await net.read(server);
  if (request === null || get(request, 0) !== 42) { return 1; }
  await net.write(server, fromArray([24]));
  net.close(server);
  const reply = await net.read(client);
  if (reply === null || get(reply, 0) !== 24 || (await net.read(client)) !== null) { return 2; }
  return 42;
}

function main() {
  const listener = net.bind("127.0.0.1", 0);
  const port = net.localPort(listener);
  const client = waitSync(net.connect("127.0.0.1", port, { timeoutMillis: 1000 }));
  const accepted = waitSync(net.accept(listener));
  if (!net.isPollingListener(listener) || !net.isSocket(accepted) || net.isSocket(listener)) { return 9; }
  if (net.localAddress(listener) !== "127.0.0.1" || net.remotePort(client) !== port) { return 3; }
  if (net.remoteAddress(accepted) !== "127.0.0.1" || net.remotePort(accepted) !== net.localPort(client)) { return 4; }
  if (waitSync(exchange(client, accepted)) !== 42) { return 5; }
  net.close(client);
  const alias = listener;
  net.close(alias);
  net.close(listener);
  try { net.localPort(listener); return 6; } catch (message) {}
  try { waitSync(net.read(client)); return 7; } catch (message) {}
  try { waitSync(net.connect("127.0.0.1", -1)); return 8; } catch (message) {}
  print(42);
  return 42;
}
