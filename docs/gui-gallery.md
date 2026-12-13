# Native GUI gallery

Run this command from the repository root on a desktop with Cargo and a
TTF or OTF font available.

```sh
node custom-test/gui-gallery/run.js
```

Pass a font path as the first argument to use a specific font. The runner
packs the font, compares the build with a source-only generation, and
opens a window at two sizes to check rendering and scaled input. It
prints the executable path under `custom-test/gui-gallery/dist/`.

Open that executable without arguments for the interactive gallery.
Type a city to filter the suggestions, edit the password field, scroll
the notes and outer pane, and try both slider orientations. The gallery
also shows live clocks and opens the date and color picker popovers.
Close the window to exit. Use `--smoke` to repeat the two-size check.
[Gallery source](../custom-test/gui-gallery/src/main.js)
