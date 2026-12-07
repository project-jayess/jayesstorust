import * as channel from "jayess:channel";
import * as thread from "jayess:thread";
import { print } from "jayess:console";

function worker(messages) {
  const request = channel.receive(messages);
  if (request?.score !== 40) { return 1; }
  channel.send(messages, { label: "result", score: 42 });
  channel.close(messages);
  return 0;
}

function main() {
  const messages = channel.create({ label: "", score: 0 });
  if (channel.receive(messages) !== null) { return 2; }
  const job = { label: "request", score: 40 };
  channel.send(messages, job);
  job.score = 1;
  const handle = thread.spawn(worker, [messages]);
  if (thread.join(handle) !== 0 || !channel.isClosed(messages)) { return 3; }
  const result = channel.receive(messages);
  if (result?.label !== "result" || result?.score !== 42 || channel.receive(messages) !== null) { return 4; }
  print(42);
  return 42;
}
