import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone classes share a receiver across initialization, inheritance, and escaping methods", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const entry = fileURLToPath(new URL("../custom-test/standalone-classes/src/main.js", import.meta.url));
  const binary = buildStandaloneProbe(compiler, entry, join(work, "source-only"), output);
  assert.equal(runStandalone(binary, [], 42), "42");

  const rejected = join(work, "rejected");
  for (const [source, diagnostic] of [
    ["class Child extends Parent {} class Parent {}", /earlier or imported Jayess class/u],
    ["class Parent {} class Child extends Parent { constructor() { return; } }", /must begin with 'super/u],
    ["class Parent {} class Child extends Parent { constructor() { super(this); } }", /before the base constructor/u],
    ["class Invalid { constructor() { return 1; } }", /constructor cannot return a value/u],
    ["class Invalid { #key = 1; static #key() {} }", /Duplicate class member '#key'/u],
    ["function read(object) { return object.#key; }", /outside its declaring class/u],
  ]) {
    const invalid = write("invalid-class.js", source);
    assert.match(runStandalone(compiler, [invalid, rejected], 1), diagnostic);
    assert.equal(existsSync(rejected), false);
  }
});
