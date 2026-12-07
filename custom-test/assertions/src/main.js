import * as assert from "jayess:assert";
import { print } from "jayess:console";

function broken() { throw "broken"; }

function main() {
  const value = { score: 42 };
  assert.ok(value);
  assert.equal(value, value);
  assert.notEqual(value, { score: 42 });
  assert.notEqual(42, "42");
  assert.equal(assert.throws(broken), "broken");
  assert.equal(assert.throws(() => assert.ok(false, null)), "Expected a truthy value");
  assert.equal(assert.throws(() => assert.fail("custom")), "custom");
  assert.equal(assert.throws(() => assert.throws(() => 42)), "Expected a Jayess exception");
  print(value.score);
  return value.score;
}
