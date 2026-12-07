import * as channel from "jayess:channel";
import { join, spawn } from "jayess:thread";
import { print } from "jayess:console";

function receive(inbox, ready) {
  channel.send(ready, true);
  return channel.receiveWithin(inbox, 30000);
}

function main() {
  const inbox = channel.create(0);
  const ready = channel.create(false);
  if (channel.receiveWithin(inbox, 1) !== null || channel.isClosed(inbox)) { return 1; }
  try { channel.receiveWithin(inbox, 1.5); return 2; } catch (message) {
    if (message !== "channel.receiveWithin: expected a supported whole nonnegative timeout in milliseconds") { return 3; }
  }
  const receiver = spawn(receive, [inbox, ready]);
  channel.receiveBlocking(ready);
  channel.send(inbox, 42);
  const result = join(receiver);
  if (result === null) { return 4; }
  const closing = spawn(receive, [inbox, ready]);
  channel.receiveBlocking(ready);
  channel.close(inbox);
  if (join(closing) !== null) { return 5; }
  channel.send(ready, true);
  if (channel.receiveWithin(ready, 0) !== true || channel.receiveWithin(ready, 0) !== null) { return 6; }
  print(result);
  return result;
}
