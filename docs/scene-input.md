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
| `click` | The left button presses and releases the same enabled element. Leaving the scene or losing window focus cancels activation. |
| `textinput`, `textcursor` | Content changes, or focus and caret changes repaint the editor |
| `textselect` | The temporary selection changes. Read it with `canvas.selectedText(surface)`. |
| `focus`, `blur` | Keyboard focus moves between scene controls. |
| `submit` | Enter submits a focused single-line editor. |
| `copy`, `cut`, `paste` | A focused editor receives a clipboard shortcut. |
| `scroll` | Wheel input or scrollbar controls change a pane's offset |

## JSX handler props

Attach `onClick`, `onHover`, and `onChange` to a scene tag with a unique
`id`. Callbacks receive the scene event and the active surface, and may
omit either trailing parameter. They return null and follow the same
capture rules as `canvas.addEventListener`.

```jsx
<rectangle id="confirm" w="120" h="36" fill="#246"
  onClick={(event, surface) => {
    canvas.setAttribute(surface, event.targetId, "text", "Confirmed");
  }}>Confirm</rectangle>
```

`onHover` receives `mouseover` and `mouseout`. `onChange` receives text
edits on editable elements. Set `disabled={true}` to suppress clicks.
`onFocus` and `onBlur` track keyboard focus, `onPress` receives
`statechange`, and `onSubmit` receives `submit`. `onClipboard` receives
the clipboard shortcut events.
Use a conditional handler with `null` in the inactive branch to omit
the listener for that rendering.
`onKeyDown` supplies the normalized key in `event.key` for the focused
element. `onDrag` supplies updated pointer coordinates while a left
press remains active, even outside the pressed shape. Set
`pointer-events="none"` on decorations that should pass pointer input
through to the control underneath. `pointer-events="bounding-box"`
uses the full shape bounds, including unpainted corners.
Rendering or drawing a scene installs its callbacks on that surface.
Drawing another scene replaces those callbacks. Manually added listeners
continue to use their explicit registration and removal API.

Run `node custom-test/scene-handlers/run.js` to check click cancellation,
disabled state, hover, text edits, and callback replacement.

## Frame handlers

`onFrame` runs once when a scene is attached. Call
`canvas.requestSceneFrame(surface, event.targetId, delayMs)` to schedule
another callback for that element. There is one pending deadline per ID,
and drawing a replacement scene discards its predecessor's deadlines.
The delay must be finite and nonnegative.

The window pump advances frames while presenting a scheduled surface
and queues another presentation when a frame updates its pixels. For
offscreen canvases, `canvas.tickSceneFrames(surface)` runs due callbacks
and returns whether they repainted.

## Anchored popovers

A fixed group can set `anchor="trigger-id"` to follow an element defined
earlier in the scene. The group paints above ordinary scene contents and
escapes ancestor scroll clipping. Its position follows the trigger while
the trigger is visible. Set `focus-owner="trigger-id"` on popup rows to
route keyboard focus to the trigger when users click inside the list.

Call `canvas.scrollElementIntoView(surface, id)` to reveal a row in its
ancestor scroll panes. [Select controls](gui-select.md)

Apply related element updates with `canvas.patchScene(surface, edits)`,
where `edits` is an immutable sequence of `{ id, name, value }` records
with string fields. Use `snapshot` from `jayess:array` to pass a
resizable array of edits. A successful patch lays out and paints the
whole change together. Invalid IDs and attributes reject the whole batch.

## Editable text

Set `text-input="true"` on a text box or closed-shape label with an ID. The box accepts committed text, arrows, Home, End, Backspace, and Delete. Shift extends the selection. `mouse-select="true"` enables pointer selection by itself and defaults to true on editable text. Ctrl+A or Meta+A selects the focused text. Temporary selection belongs to the surface and can be passed to application clipboard code.

Use `text-single-line="true"` for an editor that submits on Enter and drops
line breaks. `text-password="true"` also masks the value and suppresses
copy and cut. `placeholder` supplies visible text while the value is empty.
Read the logical value with `canvas.textValue(surface, id)`. Call
`canvas.replaceSelection(surface, value)` to replace the focused selection
and record an undo step. `canvas.replaceTextValue(surface, id, value)`
replaces an editable element's full value. A changed value records an
undo step and emits a change event. `canvas.focusElement(surface, id)`
moves focus to an eligible element. `canvas.focusedElement(surface)`
returns the focused ID or `null`. [Reusable text controls](gui-controls.md)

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
