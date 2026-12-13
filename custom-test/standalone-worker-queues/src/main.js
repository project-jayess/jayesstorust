import { get, fromArray, set } from "jayess:bytes";
import * as channel from "jayess:channel";
import * as queue from "jayess:workqueue";
import { print } from "jayess:console";
import { includes } from "jayess:string";
import { join } from "jayess:thread";

function publish(inbox, bytes) {
  channel.send(inbox, { score: 19, bytes });
  set(bytes, 0, 2);
  channel.send(inbox, { score: 23, bytes });
  channel.close(inbox);
  return inbox;
}

function identity(value) { return value; }

function main() {
  const buffer = fromArray([1]);
  const inbox = channel.create({ score: 0, bytes: buffer });
  if (channel.receiveWithin(inbox, 0) !== null) { return 1; }
  const sender = queue.run(publish, [inbox, buffer]);
  const first = channel.receiveBlocking(inbox);
  const second = channel.receiveWithin(inbox, 5000);
  if (second === null || get(first.bytes, 0) !== 1 || get(second.bytes, 0) !== 2 || get(buffer, 0) !== 1) { return 2; }
  if (join(sender) !== inbox || !channel.isClosed(inbox) || channel.receiveBlocking(inbox) !== null) { return 3; }
  const other = channel.create(0);
  try { channel.send(other, [inbox]); return 4; } catch (reason) {
    if (!includes(reason, "without handles")) { return 5; }
  }
  const results = queue.joinAll(queue.runAll([
    { args: [first.score], callback: identity },
    { callback: identity, args: [second.score] },
  ]));
  const total = results[0] + results[1];
  print(total);
  return total;
}
