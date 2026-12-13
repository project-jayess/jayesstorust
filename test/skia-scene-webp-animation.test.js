import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { test } from "node:test";
import { compileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("partial WebP frames animate through file sources and shared scene handles", { skip: !cargoAvailable }, async (t) => {
  const { entry, output, write } = fixture(t, `
    import * as canvas from "jayess:canvas";
    import { encodePng, loadAnimation } from "jayess:image";
    import { equals } from "jayess:bytes";

    function changes(surface) {
      const first = encodePng(surface);
      return canvas.tickAnimations(surface, 300) && !equals(first, encodePng(surface));
    }

    function main() {
      const file = canvas.renderScene(<scene w="192" h="108">
        <image src="motion.webp" w="192" h="108" autoplay={true}/>
      </scene>);
      const shared = canvas.renderScene(<scene w="192" h="108">
        <image src="decoded" w="192" h="108" autoplay={true}/>
      </scene>, { images: { decoded: loadAnimation("motion.webp") } });
      return changes(file) && changes(shared) ? 42 : 1;
    }
  `);
  write("motion.webp", readFileSync(new URL("../custom-test/skia-gui-full-test/src/media/motion.webp", import.meta.url)));
  const { executablePath } = await compileFile(entry, output);
  const result = spawnSync(executablePath, { cwd: dirname(entry), encoding: "utf8", timeout: 10000 });
  assert.ifError(result.error);
  assert.equal(result.status, 42, result.stderr);
});
