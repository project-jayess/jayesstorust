# Skia GUI full test

Run the workbench from the repository root with Node.js and Cargo. The
runner compares the transpile-only project with the native build, runs the
smoke checks, and opens the interactive window.

On Windows, install the WebView2 Runtime. On Linux, use an X11 desktop
with the GTK and WebKitGTK development libraries, Skia build prerequisites,
and the GStreamer media packages. [WebView requirements](webview.md) · [Linux media setup](gui-media.md#platform-setup)

```powershell
node custom-test/skia-gui-full-test/run.js --open
```

Omit `--open` to build and run just the smoke checks. The runner prints the
path to its screenshots under `temp/` and copies the executable to `dist/`.
To reopen it without Node.js or Cargo, run the executable directly. Keep its
`media/` folder beside it for animated images, video, and audio.

```powershell
.\custom-test\skia-gui-full-test\dist\skia-gui-full-test.exe
```

The Linux executable is `./custom-test/skia-gui-full-test/dist/skia-gui-full-test`.
The runner looks for Windows Arial or Linux DejaVu Sans. Set `JAYESS_TEST_FONT`
to select a TrueType or OpenType file. The source is split into JSX pages under
[`src/`](../custom-test/skia-gui-full-test/src/).

## Interactive checks

| Tab | What to try |
| --- | --- |
| **Controls** | Hover, hold, and release the animated button. Click or drag the motion pad. Use Tab, Shift+Tab, Enter, and Space, and try the disabled controls. Toggle the checkbox by clicking its label. Type `St` into the city field, submit a password, edit multiline text, and try the clipboard and undo shortcuts. Drag and click the horizontal and vertical scrollbars, then wheel inside the nested editor. Open the plain and autocomplete selects and drag both slider orientations. |
| **Dates** | Try typed dates, popovers, and all five calendar modes. Navigate through the month and year headings. Select a February 29 to March 2 range and try crossing the disabled March 4. Check the Sunday-first localized calendar. |
| **Color & clocks** | Switch among palette, spectrum, wheel, and channel editors. Change opacity and edit Hex, RGBA, or HSL. Apply and cancel a draft. Compare the local, UTC, and offset Auckland clocks and watch them update without input. |
| **Canvas** | Inspect strokes, fills, paths, curves, clips, transforms, gradient and shadow styles, and bitmap and vector text. Click the gradient tile for a hit result. Toggle the flex tile and watch its siblings reflow. The drawing reports the selected GPU raster backend. |
| **Images** | Compare PNG and JPEG, BMP, TGA, WebP, GIF, PPM, and PGM. Inspect crop, mirror, rotation, and alpha compositing. Pause or restart the animations, compare the GIF and WebP loops, and let the one-loop range finish. |
| **WebView** | Open inline HTML and the packaged form. Test CSS, script-driven preview, form submission, links, browser scrolling, native keyboard focus, and show/hide. Resize the window to check the browser's placement. Enter an HTTP(S) URL to test navigation. |
| **Media** | Play the native MP4 and WAV independently. Try pause, restart, timeline dragging, keyboard seeking, loop, mute, and volume. Unmute the clip to hear its soundtrack. The video frames render in the Skia scene. |

## Smoke checks and snapshots

The smoke run verifies presentation at a scaled window size, button and text
input, calendar selection, color editing, a live clock tick, scene patches,
Canvas readback, image decoding and animation, and WebView placement and focus.
It also checks changing video pixels on the canvas, media focus, playback,
seek, loop, mute, volume, and pause on tab exit. The WebView checks submit
the browser form, visit a localhost URL, and verify browser cleanup.

The smoke run prints its progress and exits with status `42` after passing.
Launch the executable with `--smoke` to repeat it from `dist/`. The project
runner supplies the localhost fixture and screenshot directory. Skia
snapshots capture the native canvas, including the video frame in
`media-playing.png`. Use the interactive tabs to inspect the browser surface
and listen to both media fixtures. [Native player APIs](gui-media.md)
