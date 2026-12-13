# GUI control themes

Pass the same `theme` record to buttons, checkboxes, text fields, sliders,
selects, clocks, and pickers. Each control reads the fields it uses. Supply `style`
on a control to override its theme. If both records omit a field, the
control uses its default.

```jsx
const theme = {
  fill: "#eef4f8",
  textColor: "#173652",
  outline: "#54708b",
  focusOutline: "#c16500",
  fontFamily: "ui-font",
  fontSize: 16,
  padding: 8,
  cornerRadius: 4
};

<TextInput id="search" theme={theme} placeholder="Search" />
<Button id="find" theme={theme} label="Find"
  style={{ fill: "#245488", textColor: "#fff" }} />
```

| Area | Fields |
| --- | --- |
| Labels and editors | `fontFamily`, `fontSize`, `textColor`, `padding` |
| Control shapes | `fill`, `outline`, `outlineWidth`, `focusOutline`, `focusWidth`, `cornerRadius` |
| Button and checkbox states | `hoverFill`, `pressedFill`, `disabledFill`, `transitionMs` |
| Sliders | `track`, `thumb`, `disabledThumb`, `thumbSize` |
| Select menus | `optionFill`, `optionText`, `activeFill`, `activeText`, `disabledFill`, `disabledText` |
| Calendar cells | `headerFill`, `cellFill`, `cellOutline`, `rangeFill`, `selectedFill`, `selectedText`, `todayFill`, `todayText`, `unavailableFill`, `unavailableText` |
| Color pickers | `tabFill`, `activeFill`, `activeText`, `fieldFill`, `errorOutline`, `checkerLight`, `checkerDark` |

Lengths and font sizes are in scene pixels. Register a font before you
render the scene to use its registered name as `fontFamily`. A TTF or OTF
font can be packed into the executable with `packFont`. The editor uses
the rendered font metrics and padding for caret placement.
[Fonts in scene markup](skia-scene-fonts.md)

Run `node custom-test/gui-theme/run.js` to check style overrides, slider
thumb geometry, and text editing at two sizes with a packed vector font
and a registered bitmap font. Pass a TTF or OTF path if the runner needs
a test font.
