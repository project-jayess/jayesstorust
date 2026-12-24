import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { resolveWatchOptions } from "../src/dev/watch-options.js";
import { fixture } from "./helpers/fixture.js";

test("dev watch settings use manifest paths and replace each configured list independently", (t) => {
  const { entry, write } = fixture(t, "");
  const root = dirname(entry);
  const main = write("app/src/main.js", "");
  write("app/package.json", JSON.stringify({ jayess: { watch: {
    include: ["src", "assets"], exclude: ["src/client"],
  } } }));

  const configured = resolveWatchOptions(main, root);
  assert.deepEqual(configured, {
    include: [join(root, "app/src"), join(root, "app/assets")],
    exclude: [join(root, "app/src/client")],
  });
  assert.deepEqual(resolveWatchOptions(main, root, { include: ["other"] }), {
    include: [join(root, "other")], exclude: configured.exclude,
  });
  assert.deepEqual(resolveWatchOptions(main, root, { exclude: [] }), {
    include: configured.include, exclude: [],
  });
});

test("dev watch settings diagnose invalid directory lists", (t) => {
  const { entry, write } = fixture(t, "");
  const root = dirname(entry);
  write("package.json", '{ "jayess": { "watch": { "exclude": "src/client" } } }');
  assert.throws(() => resolveWatchOptions(entry, root), /jayess\.watch\.exclude must be an array/u);
  assert.throws(() => resolveWatchOptions(entry, root, { exclude: [".."] }), /inside the project directory/u);
});
