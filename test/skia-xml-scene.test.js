import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("emits the XML tree and scene modules when a project renders an XML scene", (t) => {
  const source = readFileSync(new URL("../custom-test/skia-xml-scene/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const project = transpileFile(entry, output);
  const manifest = readFileSync(project.manifestPath, "utf8");
  assert.match(manifest, /package = "roxmltree"/u);
  assert.match(manifest, /package = "skia-safe"/u);
  for (const file of [
    "jayess_xml_tree.rs", "jayess_skia_scene.rs", "jayess_scene_geometry.rs",
    "jayess_scene_model.rs", "jayess_scene_paint.rs", "jayess_scene_points.rs", "jayess_scene_shape.rs",
    "jayess_scene_shape_model.rs", "jayess_scene_style.rs", "jayess_scene_shadow.rs",
    "jayess_scene_layout.rs", "jayess_scene_size.rs", "jayess_scene_alignment.rs", "jayess_scene_flex.rs",
    "jayess_scene_text.rs", "jayess_scene_text_font.rs", "jayess_scene_text_lines.rs", "jayess_scene_image.rs", "jayess_scene_image_file.rs",
    "jayess_scene_animation.rs", "jayess_scene_playback.rs",
  ]) {
    assert.ok(existsSync(join(output, "src", file)));
  }
  assert.equal(existsSync(join(output, "src", "jayess_scene_query.rs")), false);
  assert.equal(existsSync(join(output, "target")), false);
});

test("excludes XML dependencies from ordinary raster operations", (t) => {
  const { entry, output } = fixture(t, 'import { create, renderScene } from "jayess:canvas"; const image = create(1, 1);');
  const project = transpileFile(entry, output);
  const manifest = readFileSync(project.manifestPath, "utf8");
  assert.match(manifest, /package = "skia-safe"/u);
  assert.doesNotMatch(manifest, /roxmltree/u);
  assert.equal(existsSync(join(output, "src", "jayess_xml_tree.rs")), false);
});
