import * as bytes from "jayess:bytes";
import * as channel from "jayess:channel";
import { join, spawn } from "jayess:thread";
import { print } from "jayess:console";

function revise(packet, queue) {
  bytes.set(packet.payload, 0, 42);
  channel.send(queue, packet);
  bytes.set(packet.payload, 0, 19);
  return { packet: packet, numbers: bytes.toArray(packet.payload) };
}

function main() {
  const payload = bytes.fromArray([0, 255]);
  const packet = { payload: payload };
  const queue = channel.create(packet);
  const result = join(spawn(revise, [packet, queue]));
  const delivered = channel.receive(queue);
  if (delivered === null || bytes.get(payload, 0) !== 0) { return 1; }
  const revised = result.packet;
  if (bytes.get(delivered.payload, 0) !== 42 || bytes.get(revised.payload, 0) !== 19) { return 2; }
  var sum = 0;
  for (const number of result.numbers) { sum = sum + number; }
  if (sum !== 274 || channel.receive(queue) !== null) { return 3; }
  const answer = bytes.get(delivered.payload, 0);
  print(answer);
  return answer;
}
