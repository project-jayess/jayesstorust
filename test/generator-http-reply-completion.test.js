import assert from "node:assert/strict";
import { test } from "node:test";
import { transpile } from "jayesstorust";

test("stored HTTP producers cannot capture a generator that retains the reply", () => {
  assert.throws(() => transpile(`
    import * as http from "jayess:http";
    import { next } from "jayess:iterator";
    function* finish(reply) { yield "body"; return reply; }
    async function chunk(iterator) {
      const item = next(iterator);
      return item.value;
    }
    function main() {
      const server = http.createServer((request, reply) => {
        const iterator = finish(reply);
        http.sendTextStream(reply, () => chunk(iterator));
      });
      http.close(server);
      return 0;
    }
  `), /HTTP stream producers require cycle-safe captures/u);
});
