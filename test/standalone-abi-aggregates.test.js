import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildAggregateProbe, entry } from "../custom-test/standalone-abi-aggregates/probe.js";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { runStandalone } from "./helpers/standalone.js";

test("standalone C exports round trip nested record and tuple layouts", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const { header, plainHeader } = buildAggregateProbe(compiler, work);
  assert.match(readFileSync(header, "utf8"), /struct JayessReturn_round_trip \{\s*struct JayessNested_10_round_trip_0 item_0;\s*struct JayessOwnedBuffer item_1;\s*double item_2;/u);
  assert.match(readFileSync(plainHeader, "utf8"), /void jayess_free_return_round_trip\(struct JayessReturn_round_trip arg_0\);/u);

  if (spawnSync("clang", ["--version"]).status === 0) {
    const source = fileURLToPath(new URL("../custom-test/standalone-abi-aggregates/src/header.c", import.meta.url));
    const check = spawnSync("clang", ["-std=c11", "-fsyntax-only", "-I", dirname(header), source], { encoding: "utf8" });
    assert.ifError(check.error);
    assert.equal(check.status, 0, check.stderr);
  }

  const invalid = write("invalid-abi.json", JSON.stringify({
    jayess: {
      projectKind: "shared-library",
      exportParameters: { round_trip: [{ $nullable: "number" }, "number"], invalid_result: ["boolean"], blank: [{}] },
    },
  }));
  const rejected = join(work, "invalid");
  assert.match(runStandalone(compiler, [entry, rejected, "", invalid], 1), /\$nullable requires a fixed record or tuple/u);
  assert.equal(existsSync(rejected), false);
});
