import assert from "node:assert/strict";
import { unlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { projectSnapshot } from "../src/dev/project-changes.js";
import { fixture } from "./helpers/fixture.js";

test("dev mode tracks asset and extensionless files while skipping build outputs", (t) => {
  const { entry, write } = fixture(t, "");
  const root = dirname(entry);

  write("site/style.css", "body {}");
  const before = projectSnapshot(root);
  write("site/style.css", "body { color: red; }");
  const styled = projectSnapshot(root);
  assert.notEqual(styled, before);

  const notice = write("site/NOTICE", "Bundled asset");
  const withNotice = projectSnapshot(root);
  assert.notEqual(withNotice, styled);

  write("dist/style.css", "body { color: blue; }");
  assert.equal(projectSnapshot(root), withNotice);

  unlinkSync(notice);
  assert.equal(projectSnapshot(root), styled);
});

test("dev mode watches included directories except excluded subtrees", (t) => {
  const { entry, write } = fixture(t, "");
  const root = dirname(entry);
  const watch = { include: [join(root, "src")], exclude: [join(root, "src/client")] };
  const before = projectSnapshot(root, watch);

  write("docs/guide.md", "Outside the watch roots");
  write("src/client/assets/style.css", "body {}");
  assert.equal(projectSnapshot(root, watch), before);

  write("src/client-tools/style.css", "body {}");
  assert.notEqual(projectSnapshot(root, watch), before);
  assert.equal(projectSnapshot(root, { ...watch, include: watch.exclude }), before);
});
