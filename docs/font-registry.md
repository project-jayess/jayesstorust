# Bitmap font registry

`jayess:font` starts with an active bundled font named `jayess-default-5x7`. It has a 5×7 pixel cell, six-pixel horizontal advance, and eight-pixel line height. It covers letters, digits, spaces, and common punctuation. Lowercase letters use uppercase glyphs, and unknown characters use the bundled question mark.

- `defaultFont()` returns the active font.
- `registerFont(font)` stores a font under the name passed to `createFont`. Registering another font with that name replaces the registry entry.
- `getFont(name)` returns the named font, or the active default if the name is unknown.
- `setDefaultFont(name)` selects a registered font. An unknown name raises a catchable exception and leaves the current selection intact.

Pass `null` to `fontMetrics`, `lineHeight`, `measureText`, or `drawText` to use the default selected at call time. An explicit font handle continues to select that particular font.

You can register a font selected from the host. [System font selection](system-fonts.md)

Run `node custom-test/font-registry/run.js` to verify default rendering, named lookup, and switching defaults in both compiler modes. The native executable prints `42`.
