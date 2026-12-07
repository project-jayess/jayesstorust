# System font selection

Use `systemDefaultFont(options?)` from `jayess:font` to select a typeface from the host through Skia. `registerSystemDefaultFont(name, options?)` does the same and registers the returned font under `name`. Call `setDefaultFont(name)` separately to use that registration as the active default.

Pass an options object, `null`, or omit the options. The supported fields are:

| Field | Behavior |
| --- | --- |
| `family` | Ask Skia for this family. An empty value selects the host default. |
| `size` | Size in canvas pixels for vector fonts. Defaults to 16. |
| `disabled` | Use the bundled 5×7 font directly. Defaults to `false`. |

If Skia cannot find a typeface, the result uses the bundled bitmap glyphs at their native size. That fallback stays the same when an application switches its active default. Use `isVectorFont(font)` to check whether the selected handle uses vector rendering.

System fonts are selected at runtime. Use an explicit [font file](vector-font-files.md) or [packed asset](vector-font-files.md) for reproducible typography across hosts.

Run `node custom-test/system-font/run.js` to verify default selection, fallback, and registry behavior in both compiler modes. Pass `--require-vector` to require successful host discovery. The native probe prints `42`.
