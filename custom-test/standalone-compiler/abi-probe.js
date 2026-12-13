import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export function buildAbiProbe(compiler, work, project, name) {
  const entry = fileURLToPath(new URL("src/library.js", project));
  const checkedSource = join(work, `${name}-source`);
  const checkedBuild = join(work, `${name}-checked`);
  const options = { encoding: "utf8", timeout: 120000 };
  const [, checked] = execFileSync(compiler, [entry, checkedSource, checkedBuild], options).trim().split(/\r?\n/u);
  assert.equal(existsSync(join(checkedSource, "target")), false);
  for (const file of ["Cargo.toml", "src/lib.rs", "jayess.h"]) {
    assert.deepEqual(readFileSync(join(checkedSource, file)), readFileSync(join(checkedBuild, file)));
  }
  const manifest = JSON.parse(readFileSync(new URL("package.json", project), "utf8"));
  manifest.jayess.catchExportErrors = false;
  const plainManifest = join(work, `${name}-plain.json`);
  writeFileSync(plainManifest, JSON.stringify(manifest));
  const plainBuild = join(work, `${name}-plain`);
  const plain = execFileSync(compiler, [entry, "", plainBuild, plainManifest], options).trim();
  const suffix = process.platform === "win32" ? ".exe" : "";
  const host = join(work, `${name}-host${suffix}`);
  const source = fileURLToPath(new URL("src/host.rs", project));
  execFileSync("rustc", ["--edition", "2021", source, "-o", host], options);
  assert.equal(execFileSync(host, [checked, plain], options).trim(), "42");
  return { host, checked, plain, header: join(checkedBuild, "jayess.h"), plainHeader: join(plainBuild, "jayess.h") };
}
