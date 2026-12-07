import { createCancellationToken, cancel, cancellationReason } from "jayess:async";
import * as schema from "jayess:validate";
import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* finish(value) {
  try {
    return value;
  } finally {
    yield 42;
  }
}

function main() {
  const token = createCancellationToken();
  const iterator = finish(token);
  next(iterator);
  const pending = completion(iterator, createCancellationToken());
  if (pending.done || pending.value !== null) { return 1; }
  cancel(token, "cancelled during cleanup");
  next(iterator);
  const state = completion(iterator, createCancellationToken());
  const returned = state.value;
  if (!state.done || returned === null || returned !== token) { return 2; }
  if (cancellationReason(returned) !== "cancelled during cleanup") { return 3; }
  const mismatch = completion(iterator, schema.number());
  if (mismatch.value !== null) { return 4; }

  const container = { rule: schema.number(), token: token };
  const nested = finish(container);
  next(nested);
  next(nested);
  const nestedState = completion(nested, { rule: schema.string(), token: createCancellationToken() });
  const result = nestedState.value;
  if (result === null || result !== container || result.token !== token) { return 5; }
  print(schema.assertValid(result.rule, 42));
  return 42;
}
