# Packed XML and images

`packXml(path)` from `jayess:canvas` embeds a UTF-8 XML file and returns
its text. `packImage(path)` from `jayess:image` or `jayess:canvas` embeds
an encoded image and returns a raster surface when the program decodes it.

Pass a relative string literal to each helper. The compiler resolves it
from the Jayess module that contains the call. Use `transpileFile()` to
emit the Cargo project or `compileFile()` to build the executable. The
project stores each distinct asset once per extension beside the Rust
sources. Rust embeds XML with `include_str!` and images with `include_bytes!`.

Pass packed image handles in the `images` map so an XML scene can resolve
them by the keys in its `src` attributes. For example, a scene containing
`<image src="mark" w="32" h="32" />` can use this code.

```js
import { packXml, renderScene } from "jayess:canvas";
import { packImage } from "jayess:image";

function main() {
  const xml = packXml("./scene.xml");
  const mark = packImage("./mark.png");
  const surface = renderScene(xml, { images: { mark } });
  return 0;
}
```

Asset path errors and invalid UTF-8 in packed XML produce diagnostics
during transpilation. Scene parsing checks XML syntax and attributes.
Packed images use the static raster decoders for BMP, GIF, JPEG, PNG,
TGA, WebP, and ASCII PPM and PGM. Encoded image errors raise a catchable
exception when the packed call runs. [Image codecs](skia-image-codecs.md) ·
[XML image maps](skia-xml-image.md)

Run `node custom-test/skia-packed-assets/run.js` to compare both compiler
modes and build the probe. The executable in
`custom-test/skia-packed-assets/dist/` renders from embedded files and
prints `42` from an empty working directory.
