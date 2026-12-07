# Loading vector fonts with Skia

`loadFont(name, path, { size })` reads a TTF or OTF file at runtime and registers the resulting handle. The size is in canvas pixels and defaults to 16 when omitted. Relative paths use the executable's working directory. Read errors, invalid sizes, and files Skia cannot decode raise catchable exceptions.

The handle works with the same measurement, registry, and drawing APIs as bitmap fonts. Text width uses Skia's glyph advances, alignment uses the line height and baseline, and drawing uses the current canvas transform and clip. Measurement and drawing use Skia's simple text path. Advanced shaping remains open.

Use `packFont("./font.ttf", { name: "demo", size: 24 })` to embed a TTF or OTF file. The relative path is resolved from the source module. Transpilation checks the font header and writes one copy of each asset beside the Rust sources. Rust embeds the bytes into the executable. Skia decodes the font when the packaged call runs. Use `registerFont` to make that handle available by name.

Run `node custom-test/vector-font-pack/run.js path/to/font.ttf` to verify both compiler modes and render the embedded font without a runtime font file. The path may also point to an OTF file.

Run `node custom-test/vector-font/run.js path/to/font.ttf` to verify both compiler modes. The runner tries a known host font if no path is supplied. The executable takes the font path as its argument and prints `42` after checking two sizes and rendered pixels. The regression test uses the host fixture or the path in `JAYESS_TEST_FONT`.
