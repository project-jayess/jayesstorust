import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("both browsers generate the same native renderer and window interop", (t) => {
  const { write, output } = fixture(t, "");
  write("package.json", JSON.stringify({ jayess: { rustCrates: { engine: { path: "engine", signatures: {
    frame: { parameters: ["Arc<winit::window::Window>", "u32"], result: "bool" },
  } } } } }));
  for (const backend of ["webgui", "cef"]) {
    const entry = write(`${backend}.js`, `
      import { load } from "jayess:${backend}";
      import { frame } from "rust:engine";
      function main() {
        const ui = load("<button>Pause</button>");
        ui.attachRenderer(260, (host, info) => info.closing ? false : frame(host, info.viewportWidth));
        return ui.detachRenderer() ? 0 : 1;
      }
    `);
    const target = join(output, backend);
    const project = transpileFile(entry, target);
    const rust = readFileSync(project.entryPath, "utf8");
    assert.match(rust, /mod jayess_window_renderer;/u);
    assert.match(rust, /jayess_window::native_window\(&arg_0\)/u);
    assert.match(readFileSync(join(target, "src", "jayess_browser_window.rs"), "utf8"), /renderer::attach/u);
    assert.equal(existsSync(join(target, "target")), false);
    assert.doesNotMatch(readFileSync(project.manifestPath, "utf8"), /wgpu/u);
  }
});
