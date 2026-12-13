# Select controls

`Select` uses labeled `Option` children. Each option has a string `value`.
The control displays the label for the supplied value. If the value is
absent from the list it shows `label` until the user chooses.

```jsx
import { Option, Select } from "@jayess/gui";

function settings(state) {
  return <Select id="density" value={state.density} label="Display density"
    onChange={(value = "") => { state.density = value; }}>
    <Option value="comfortable">Comfortable</Option>
    <Option value="compact">Compact</Option>
    <Option value="dense" disabled={true}>Dense</Option>
  </Select>;
}
```

Click the trigger or activate it with the keyboard. Arrow keys move the
highlight, skipping disabled options. Home and End move to the first and
last enabled option. Click a row or press Enter to choose it. Escape or
clicking outside closes the list. `disabled={true}` on the select removes
the trigger from Tab navigation and prevents opening.

The list stays linked to the trigger while its scroll pane moves. It
opens above the trigger when there is more room there. `rowHeight` and
`maxRows` set the list dimensions. Long lists use scene scrollbars, and
the highlighted option scrolls into view. Use `theme` and `style` to
set colors, fonts, padding, and outlines. [GUI control themes](gui-theme.md)

Set `autocomplete={true}` to filter the options by typing in the trigger.
[Field autocomplete](gui-autocomplete.md)

Run `node custom-test/gui-select/run.js` to test selection and scrolling
and build the runnable probe under `custom-test/gui-select/dist/`.
Add `--desktop` to verify a native window. Launch the printed executable
to interact with the dropdown.
