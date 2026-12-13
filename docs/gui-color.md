# ColorPicker

Use a stable `id` for each picker. `value` and `onChange` use a
`jayess:color` record with `red`, `green`, `blue`, and `alpha` fields.
[Color values](color.md)

```jsx
import { ColorPicker } from "@jayess/gui/color";
import { rgba } from "jayess:color";

export function AccentColor({ onChange }) {
  return <ColorPicker id="accent" presentation="popover" variant="spectrum"
    label="Accent color" value={rgba(45, 112, 172, 0.8)}
    showAlpha={true} w={320} onChange={onChange} />;
}
```

| `variant` | Initial view |
| --- | --- |
| `palette` | Named swatches. Pass `palette={[{ label: "Ocean", color: "#2d70ac" }]}` to supply them. |
| `spectrum` (default) | A saturation and value plane with a hue slider. |
| `wheel` | A hue wheel with separate saturation and value controls. |
| `channels` | Hex, RGB or RGBA, and HSL fields. |

Use the tabs to switch views while retaining the color and opacity.
Enter submits a field edit. Hex accepts `#rgb`, `#rrggbb`, and, with
opacity enabled, `#rrggbbaa`. RGB channels are integers from 0 to 255.
Optional alpha ranges from 0 to 1. HSL uses comma-separated hue degrees
and saturation and lightness percentages, such as `205, 50, 40`.

`presentation="inline"` reports edits immediately. The swatch in
`presentation="popover"` opens a draft with current and draft previews.
Apply commits the selection. Cancel or Escape restores the prior color
and trigger focus. Moving focus outside dismisses the draft. Set
`showAlpha={false}` to hide opacity editing. Pass `theme` and `style`
to customize the fields, tabs, focus, and checkerboard. [GUI themes](gui-theme.md)

Run `node custom-test/gui-color/run.js` to build the picker probe. It
checks rendered gradients, keyboard editing, preserved alpha across
tabs, and popover Apply and Cancel. [Probe source](../custom-test/gui-color/src/main.js)
