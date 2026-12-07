import * as net from "jayess:net";
import * as timers from "jayess:timers";
import { fromArray, get } from "jayess:bytes";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";

function main() {
  var calls = 0;
  const listener = net.listen("127.0.0.1", 0, (socket) => {
    calls++;
    waitSync(net.write(socket, fromArray([42])));
    net.close(socket);
  }, { scheduled: true });
  const port = net.localPort(listener);
  const first = waitSync(net.connect("127.0.0.1", port));
  const second = waitSync(net.connect("127.0.0.1", port));
  if (calls !== 0) { return 1; }
  if (!timers.runNext() || !timers.runNext() || calls !== 2) { return 2; }
  const firstBytes = waitSync(net.read(first));
  const secondBytes = waitSync(net.read(second));
  if (firstBytes === null || secondBytes === null) { return 3; }
  if (get(firstBytes, 0) !== 42 || get(secondBytes, 0) !== 42) { return 4; }

  const manual = waitSync(net.connect("127.0.0.1", port));
  waitSync(net.dispatch(listener));
  if (calls !== 3) { return 5; }
  net.close(manual);
  net.close(first);
  net.close(second);
  net.close(listener);
  if (timers.runNext()) { return 6; }
  print(42);
  return 42;
}
