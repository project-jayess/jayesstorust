import { completion, next, receive } from "jayess:iterator";

function example(payload, numeric) {
  return { items: [payload, numeric ? 0 : ""] };
}

function* read(payload) {
  return receive(yield 19, example(payload, true));
}

function exchange(payload, input) {
  const cursor = read(payload);
  next(cursor);
  next(cursor, input);
  return completion(cursor, example(payload, true)).value;
}

export function testPartial() {
  const accepted = exchange({ points: 0 }, { items: [{ points: 42 }, "text alternative"] });
  const wrongKind = exchange({ points: 0 }, { items: [{ points: "wrong" }, "text alternative"] });
  const wrongField = exchange({ points: 0 }, { items: [{ name: 42 }, "text alternative"] });
  return accepted !== null && accepted.items[0].points === 42 && wrongKind === null && wrongField === null;
}
