import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("lowers nested image maps to native handle entries", (t) => {
  const probe = new URL("../custom-test/skia-scene-image/src/main.js", import.meta.url);
  const { entry, output } = fixture(t, readFileSync(probe, "utf8"));
  const { entryPath } = transpileFile(entry, output);
  const rust = readFileSync(entryPath, "utf8");
  assert.match(rust, /parse_scene_with_images\(/u);
  assert.match(rust, /vec!\[\("first", crate::jayess_scene_image::ImageInput::Raster\(fields\.0\.clone\(\)\)\)/u);
});

test("rejects non-image values before creating Cargo output", (t) => {
  const { entry, output } = fixture(t, `import { renderScene } from "jayess:canvas";
    renderScene("<scene/>", { images: { logo: 2 } });`);
  assert.throws(() => transpileFile(entry, output), /Field 'logo' in 'renderScene'.*rasterSurface/u);
  assert.equal(existsSync(output), false);
});

test("emits the animation loader independently of XML scene support", (t) => {
  const { entry, output } = fixture(t, `import { loadAnimation } from "jayess:image";
    const clip = loadAnimation("missing.gif");`);
  const project = transpileFile(entry, output);
  assert.match(readFileSync(project.entryPath, "utf8"), /jayess_scene_animation::load_animation/u);
  assert.doesNotMatch(readFileSync(project.manifestPath, "utf8"), /roxmltree/u);
});

test("transpiles file-backed scenes without opening image assets or building", (t) => {
  const { entry, output } = fixture(t, `import { renderScene } from "jayess:canvas";
    renderScene('<scene w="4" h="4"><image src="missing.png" w="4" h="4"/></scene>');`);
  const { entryPath } = transpileFile(entry, output);
  assert.match(readFileSync(entryPath, "utf8"), /missing\.png/u);
  assert.equal(existsSync(join(output, "target")), false);
});
