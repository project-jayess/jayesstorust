import { completion, next, receive } from "jayess:iterator";

class Accepted { points = 42; }
class Other { points = 42; }
class Rejected { points = 42; }

function sample(first) { return first ? new Other() : new Accepted(); }

function* exchange() { return receive(yield 0, sample(true)); }

export function testClasses() {
  const cursor = exchange();
  const payload = new Accepted();
  next(cursor);
  if (!next(cursor, payload).done || completion(cursor, sample(true)).value !== payload) { return false; }
  const wrong = exchange();
  next(wrong);
  next(wrong, new Rejected());
  return completion(wrong, sample(true)).value === null;
}
