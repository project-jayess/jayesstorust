import { create, getPixel } from "jayess:canvas";
import { rgba } from "jayess:color";
import { print } from "jayess:console";
import { drawText, measureText, packFont } from "jayess:font";
import { existsSync } from "jayess:fs";

function main() {
  if (existsSync("fixture.ttf")) { return 1; }
  const large = packFont("./fixture.ttf", { name: "large", size: 24 });
  const small = packFont("./fixture.ttf", { name: "small", size: 12 });
  const wide = measureText(large, "A");
  const narrow = measureText(small, "A");
  if (wide.width <= narrow.width || wide.height <= narrow.height) { return 2; }
  const surface = create(40, 36);
  drawText(surface, large, "A", 0, 0, rgba(255, 0, 0, 1));
  for (var y = 0; y < 36; y++) {
    for (var x = 0; x < 40; x++) {
      const pixel = getPixel(surface, x, y);
      if (pixel !== null && pixel.alpha > 0) { print(42); return 42; }
    }
  }
  return 3;
}
