import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone dates share UTC, civil calendar, and time-zone behavior", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  for (const [name, expected] of [
    ["date", "42"], ["calendar-date", "Date-only parsing, calendar shifts, and zoned dates passed."], ["date-zone-clock", "42"],
  ]) {
    const entry = fileURLToPath(new URL(`../custom-test/${name}/src/main.js`, import.meta.url));
    const source = join(work, `${name}-rust`);
    const program = buildStandaloneProbe(compiler, entry, source, join(work, `${name}-native`));
    assert.equal(runStandalone(program, [], 42), expected);
    const manifest = readFileSync(join(source, "Cargo.toml"), "utf8");
    assert.match(manifest, /jayess_chrono = \{ package = "chrono", version = "=0\.4\.42", default-features = false, features = \["std", "now"\]/u);
    assert.equal(manifest.includes('package = "jiff"'), name !== "date");
  }

  const source = write("civil.js", `
    import { parseCalendarDate } from "jayess:date";
    function main() {
      const date = parseCalendarDate("2024-02-29");
      return date?.day === 29 ? 42 : 1;
    }`);
  const rust = join(work, "civil-rust");
  const program = buildStandaloneProbe(compiler, source, rust, join(work, "civil-native"));
  assert.equal(runStandalone(program, [], 42), "");
  assert.doesNotMatch(readFileSync(join(rust, "Cargo.toml"), "utf8"), /package = "chrono"/u);
});
