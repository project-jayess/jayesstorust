import { delay } from "jayess:async";
import { completion, next } from "jayess:iterator";

export async function checkFailure() {
  const reason = { message: "generator failed" };
  const fail = async function* () {
    try {
      yield 19;
      throw reason;
    } finally {
      yield await delay(23, 0);
    }
    yield "unreachable";
  };
  const cursor = fail();
  const first = (await next(cursor)).value ?? 0;
  if (first + 23 !== 42 || (await next(cursor)).value !== 23) { return false; }
  try {
    await next(cursor);
    return false;
  } catch (error) {
    if (error !== reason) { return false; }
  }
  return (await next(cursor)).done && completion(cursor).done;
}
