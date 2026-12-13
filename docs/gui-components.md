# Skia GUI component coverage

The Node.js compiler builds JSX-style markup for the Skia scene renderer.
The scene APIs provide hit testing, pointer state, text editing, scrolling,
and deferred presentation. The [checklist](../checklist.md#reusable-skia-controls)
tracks the reusable controls and bindings that build on those APIs.

| Area | Available today | Component work |
| --- | --- | --- |
| Buttons and clicks | `Button` and `Checkbox` support pointer and keyboard activation, focus styles, disabled state, and configurable hover and press transitions. [GUI controls](gui-controls.md) | |
| Scrollbars | `ScrollArea`, text editors, select lists, and color palettes use the scene's scrollable viewports. [Scene scrolling](scene-scrolling.md) | |
| Fonts and styles | Controls and pickers support shared themes, local overrides, and registered bitmap and packed vector fonts. [GUI themes](gui-theme.md) | |
| Text fields | `TextInput` and `TextArea` support editable text and clipboard shortcuts. Single-line inputs also support password masking and opt-in suggestions. [GUI controls](gui-controls.md) · [Autocomplete](gui-autocomplete.md) | |
| Select lists | `Select` supports `Option` children, disabled choices, keyboard navigation, an anchored scrollable dropdown, and opt-in autocomplete. [Select controls](gui-select.md) | |
| Sliders | `Slider` supports horizontal and vertical ranges, pointer dragging, and keyboard input. [Slider controls](gui-controls.md#sliders) | |
| Clocks | `Clock` supports live time, time zones, signed offsets, and optional dates. [Live clocks](gui-clock.md) | |
| Calendars | `DatePicker` supports five modes, localized labels, disabled dates, and validated typed entry. [Date pickers](gui-calendar.md) | |
| Colors | `ColorPicker` supports palette, spectrum, wheel, and channel views and an optional draft popover. [Color pickers](gui-color.md) | |
| Media | `VideoPlayer` and `AudioPlayer` provide native Windows and Linux playback with Skia controls. [Native media players](gui-media.md) | macOS playback backend. |
| Web content | `WebView` embeds native browser content in a JSX scene. [WebView](webview.md) | Native smoke testing on macOS. |
| JSX | Nested scene and component tags, typed props, repeated child markup, and live scene handlers. [Scene markup](scene-markup.md) | |

## Editable JSX scene

```jsx
function editorScene(initialText) {
  return (
    <scene w="240" h="160">
      <group id="pane" w="220" h="130" overflow-y="auto">
        <text id="notes" w="200" h="80" text-input={true} overflow-y="auto">
          {initialText}
        </text>
        <rectangle y="153" w="180" h="20" fill="#567"/>
      </group>
    </scene>
  );
}
```

Pass the markup to `canvas.renderScene` and forward input through
`canvas.dispatchEvent`. The existing [scene component probe](../custom-test/scene-components/src/main.js)
shows how to pass props to a reusable JSX component.

## Run the gallery

Run the controls together in a native window using a packed font.
[Gallery runner and controls](gui-gallery.md)

Use the Windows or Linux workbench to check the controls alongside Canvas drawing,
image formats, native animation, WebView, video, and audio. [Skia GUI full test](skia-gui-full-test.md)
