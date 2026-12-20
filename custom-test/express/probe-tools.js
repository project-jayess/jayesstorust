import assert from "node:assert/strict";

export async function verifyRequestTools(request) {
  const respond = (correlation) => request("/tools/locals?mode=one+two", { headers: { "X-Correlation": correlation } });
  const [first, second] = await Promise.all([respond("first"), respond("second")]);
  assert.equal(first.status, 201);
  assert.equal(first.headers.get("x-tools"), "active");
  assert.deepEqual(await first.json(), { correlation: "first", mode: "one two" });
  assert.deepEqual(await second.json(), { correlation: "second", mode: "one two" });
  const failed = await request("/tools/error");
  assert.equal(failed.status, 500);
  assert.deepEqual(await failed.json(), { message: "tool error", correlation: "anonymous" });
  const timeout = await request("/tools/timeout");
  assert.equal(timeout.status, 504);
  assert.equal(await timeout.text(), "Handler deadline exceeded");
  const streamed = await request("/tools/stream");
  assert.equal(streamed.headers.get("content-type"), "text/plain");
  assert.equal(await streamed.text(), "first\nsecond\n");
}
