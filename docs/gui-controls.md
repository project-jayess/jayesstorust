# Jayess GUI controls

Install the source package from `packages/gui/` into the consuming project.
Jayess resolves its `jayess` export to JSX components built on the Skia scene
editor and event system. Give each control a unique `id`.

```jsx
import { Button, Checkbox, ScrollArea, TextInput } from "@jayess/gui";

function form(state) {
  return (<scene w="260" h="140">
    <ScrollArea id="form" w={260} h={140}>
      <Button id="save" label="Save" onClick={() => { state.saved = true; }}/>
      <Checkbox id="show-grid" y={42} label="Show grid" checked={state.showGrid}
        onChange={(checked = false) => { state.showGrid = checked; }}/>
      <TextInput id="password" y={84} type="password" placeholder="Password"
        onSubmit={(value = "") => { state.password = value; }}/>
    </ScrollArea>
  </scene>);
}
```

Tab and Shift+Tab move through enabled controls. Enter and Space activate
focused buttons and checkboxes. The checkbox passes the new boolean to
`onChange`. Provide updated `checked` and `value` props when you draw a new
scene. The callback defaults in the example give Jayess the parameter types.

`TextArea` shares the editor with `TextInput` and accepts line breaks.
`TextInput` calls `onSubmit` when Enter is pressed. Both support `onChange`,
placeholders, and the platform's copy, cut, paste, and undo shortcuts.
Password fields draw a mask per grapheme and supply the actual value to their
callbacks. Copy and cut skip masked selections.

Pass `suggestions` to opt into a scrollable suggestion menu.
[Field autocomplete](gui-autocomplete.md)

Use `style` to override colors, font size and family, or focus outlines.
Pass `theme` to reuse those settings across controls. [GUI control themes](gui-theme.md)
Set `ScrollArea` overflow per axis with `overflowX` and `overflowY`.
Forward window input with `canvas.dispatchEvent` and queue a redraw when
it returns events. [Scene input and handlers](scene-input.md)

## Motion

Set `style.transitionMs` on `Button` or `Checkbox` to animate changes
between the fill colors for resting, hovered, and pressed states. Each
transition starts from the current color, including when a second event
interrupts it. The default is an immediate update.
[Scene frame handlers](scene-input.md#frame-handlers)

## Sliders

```jsx
import { Slider } from "@jayess/gui";

function volumeControl(state) {
  return <Slider id="volume" min={0} max={100} step={5} value={state.volume}
    style={{ track: "#d6e0eb", thumb: "#245488" }}
    onChange={(value = 0) => { state.volume = value; }} />;
}
```

Use `orientation="vertical"` for a range that increases upward. The
arrow keys move by one step. Home and End move to the two endpoints.
The pointer follows the same step rules from the first press through
dragging. Both endpoints are available even when the step does not divide
the whole range. Set `disabled={true}` to skip pointer input and Tab focus.

## Probes

Run these probes from the repo root. Each generates Rust under `temp/` and
copies the executable to `custom-test/gui-controls/dist/`.

- `node custom-test/gui-controls/run.js` checks button, checkbox, focus, and scrollbar input.
- `node custom-test/gui-controls/run.js --fields` checks editing, clipboard routing, and password masking.
- `node custom-test/gui-controls/run.js --motion` checks interrupted color transitions and scene replacement.
- `node custom-test/gui-controls/run.js --sliders` checks horizontal and vertical sliders, including input in a scroll pane.
- `node custom-test/gui-controls/run.js --desktop` opens a window and verifies presentation. Launch the printed executable to interact with the controls.

See [Select controls](gui-select.md) and [Live clocks](gui-clock.md) for
their JSX examples and executable probes.
