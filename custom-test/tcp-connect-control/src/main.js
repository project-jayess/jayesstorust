import * as net from "jayess:net";
import { cancel, createCancellationToken, waitSync } from "jayess:async";
import { print } from "jayess:console";

function main() {
  const listener = net.bind("127.0.0.1", 0);
  const port = net.localPort(listener);
  const cancelled = createCancellationToken();
  cancel(cancelled, "cancelled before dialing");
  try { waitSync(net.connectWithCancellation("127.0.0.1", port, {}, cancelled)); return 1; } catch (message) {
    if (message !== "net.connectWithCancellation: cancelled before dialing") { return 2; }
  }
  try { waitSync(net.connectWithTimeout("127.0.0.1", port, {}, 0)); return 3; } catch (message) {
    if (message !== "net.connectWithTimeout: connection timed out") { return 4; }
  }
  try { waitSync(net.connectWithTimeout("127.0.0.1", port, {}, -1)); return 5; } catch (message) {}
  const active = createCancellationToken();
  const client = waitSync(net.connectWithTimeoutAndCancellation("127.0.0.1", port, { timeoutMillis: 500 }, 1000, active));
  const peer = waitSync(net.accept(listener));
  if (net.localPort(peer) !== port || net.remotePort(client) !== port) { return 6; }
  net.close(client);
  net.close(peer);
  const other = waitSync(net.connectWithTimeout("127.0.0.1", port, {}, 1000));
  net.close(waitSync(net.accept(listener)));
  net.close(other);
  net.close(listener);
  print(42);
  return 42;
}
