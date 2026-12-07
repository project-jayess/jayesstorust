import * as image from "jayess:image";
import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const background = { alpha: 1, red: 20, blue: 50, green: 31 };
  const turquoise = { red: 53, green: 201, blue: 172, alpha: 1 };
  const gold = { red: 255, green: 215, blue: 119, alpha: 1 };
  const surface = image.create(320, 180, background);
  const scratch = canvas.create(1, 1);
  canvas.clear(scratch, gold);
  const alias = image.fillRect(surface, 32, 36, 256, 108, turquoise);
  canvas.fillEllipse(alias, 112, 48, 96, 84, gold);
  if (surface === alias && image.width(surface) === 320 && canvas.height(alias) === 180
      && canvas.width(scratch) === 1 && image.savePng(surface, "canvas.png")) {
    print("Skia canvas wrote canvas.png");
    print(42);
    return 42;
  }
  return 0;
}
