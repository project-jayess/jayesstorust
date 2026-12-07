# Loading bitmap font files

`loadFont(name, path)` from `jayess:font` reads a UTF-8 JSON bitmap font at runtime. Relative paths use the executable's working directory. The JSON contains the same metrics and glyph rows as [custom bitmap fonts](bitmap-font.md).

```json
{
  "charWidth": 2,
  "charHeight": 2,
  "advance": 3,
  "baseline": 1,
  "lineHeight": 3,
  "glyphs": {
    "A": ["10", "01"],
    "?": ["01", "10"]
  }
}
```

A successful load registers the font under `name` and returns that handle. The active default can be selected with `setDefaultFont(name)`. A read or validation error raises a catchable exception and leaves the registry intact.

Both compiler modes can emit a program that uses `loadFont` before the font file exists. Supply the asset at runtime. The same entry point accepts TTF and OTF assets. [Vector font loading](vector-font-files.md)

Run `node custom-test/bitmap-font-file/run.js` to verify runtime loading, rendering, and registration in both compiler modes. The probe writes its sample files under `temp/` and prints `42`.

## Pack a font into the project

Use `packFont("./glyphs.json", { name: "demo" })` to embed a bitmap font. The path must be a relative string literal, resolved from the source module containing the call. Transpilation reads the file and checks its JSON syntax. The generated code validates glyphs and metrics when it constructs the font handle. Call `registerFont` if the handle should be available by name.

The generated project stores the asset beside the Rust sources and embeds it with `include_bytes!`. The executable can run in a directory without the original JSON file. Run `node custom-test/bitmap-font-pack/run.js` to verify both compiler modes and draw the packed font from an empty scratch directory.
