import * as channel from "jayess:channel";
import * as thread from "jayess:thread";
import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";

function worker(messages) {
  channel.send(messages, 42);
  channel.close(messages);
  return true;
}

function* finish(value) {
  try {
    return value;
  } finally {
    yield 1;
  }
}

function main() {
  const messages = channel.create(0);
  const handle = thread.spawn(worker, [messages]);
  const iterator = finish({ messages: messages, worker: handle });
  const example = { messages: channel.create(0), worker: handle };
  next(iterator);
  const pending = completion(iterator, example);
  if (pending.done || pending.value !== null) { return 1; }
  next(iterator);
  const done = completion(iterator, example);
  const returned = done.value;
  if (!done.done || returned === null || returned.messages !== messages || returned.worker !== handle) { return 2; }
  if (!thread.join(returned.worker) || !channel.isClosed(returned.messages)) { return 3; }
  const score = channel.receive(returned.messages);
  if (score !== 42 || channel.receive(messages) !== null) { return 4; }
  const mismatch = completion(iterator, { messages: channel.create(""), worker: handle });
  if (mismatch.value !== null) { return 5; }
  print(score);
  return 42;
}
