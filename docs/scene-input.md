# Scene input

Pass a window event to `canvas.dispatchEvent(surface, event)` to update an attached scene. The returned sequence contains emitted events. Request a deferred window redraw after dispatch when the sequence contains events.

```js
const event = window.waitEvent(view, 30);
if (event !== null) {
  if (canvas.dispatchEvent(surface, event)) { window.requestRender(view, surface); }
}
if (canvas.tickTextCursor(surface)) { window.requestRender(view, surface); }
```

Positioned events use canvas pixels. If the window scales a canvas snapshot, convert the physical pointer coordinates to the source canvas dimensions before dispatch.

`canvas.addEventListener(surface, name, (event, activeSurface) => { ... })` returns the registered callable. Pass it to `removeEventListener` with the same surface and name. Callbacks see updated scene state and can use `setAttribute` for a redraw. Stable element IDs identify targets. State and listeners belong to each individual surface.

| Scene event | When it is emitted |
| --- | --- |
| `mouseover`, `mouseout` | The top hit element changes |
| `statechange` | The left button presses or releases a hit element. Read `event.pressed`. |
| `textinput`, `textcursor` | Content changes, or focus and caret changes repaint the editor |
| `textselect` | The temporary selection changes. Read it with `canvas.selectedText(surface)`. |
| `scroll` | Wheel input or scrollbar controls change a pane's offset |

## Editable text

Set `text-input="true"` on a text box or closed-shape label with an ID. The box accepts committed text, arrows, Home, End, Backspace, and Delete. Shift extends the selection. `mouse-select="true"` enables pointer selection by itself and defaults to true on editable text. Ctrl+A or Meta+A selects the focused text. Temporary selection belongs to the surface and can be passed to application clipboard code.

```xml
<rectangle id="message" w="220" h="120" padding="8" fill="#fff"
  font-color="#142435" text-align-x="left" text-align-y="top"
  text-input="true" text-select="0 5" overflow-y="auto">Hello Jayess</rectangle>
```

The XML `text-select` range uses half-open grapheme indices and persists independently of pointer or keyboard selection. Set it to `"none"` to clear the highlight. Committed carriage returns and CRLF pairs become line feeds. Caret movement and deletion operate on grapheme boundaries.

Ctrl+Z or Meta+Z undoes edits from the current focus session. Add Shift to redo. Consecutive edits of the same kind within 300 ms are grouped until navigation, selection, or a different kind of edit. New edits discard the redo branch. The caret blinks on a monotonic clock and `tickTextCursor` repaints only when its visible state changes.

Run `node custom-test/scene-text-input/run.js` to check text editing and geometry. Run `node custom-test/scene-text-input/desktop.js` to build and smoke-test the desktop probe. Launch its `dist/scene_text_desktop.exe` to type, select, undo, and scroll with native input.

On Windows, run the host-input probe after building the desktop executable.

```powershell
./test/helpers/windows-scene-input.ps1 -Executable ./custom-test/scene-text-input/dist/scene_text_desktop.exe
```
