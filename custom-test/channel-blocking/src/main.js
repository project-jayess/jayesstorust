import * as channel from "jayess:channel";
import { join, spawn } from "jayess:thread";
import { print } from "jayess:console";

function receive(inbox, ready) {
  channel.send(ready, true);
  return channel.receiveBlocking(inbox);
}

function main() {
  const inbox = channel.create(0);
  const ready = channel.create(false);
  if (channel.receive(inbox) !== null) { return 1; }
  const first = spawn(receive, [inbox, ready]);
  if (channel.receiveBlocking(ready) !== true) { return 2; }
  channel.send(inbox, 42);
  const result = join(first);
  if (result === null) { return 3; }
  const second = spawn(receive, [inbox, ready]);
  const third = spawn(receive, [inbox, ready]);
  if (channel.receiveBlocking(ready) !== true || channel.receiveBlocking(ready) !== true) { return 4; }
  channel.close(inbox);
  if (join(second) !== null || join(third) !== null) { return 5; }
  channel.send(ready, true);
  channel.close(ready);
  if (channel.receiveBlocking(ready) !== true || channel.receiveBlocking(ready) !== null) { return 6; }
  print(result);
  return result;
}
