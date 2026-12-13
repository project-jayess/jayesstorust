# Autocomplete for GUI fields

Pass a list of strings as `suggestions` to a `TextInput`. The menu
filters visible labels by case-insensitive substring as the text changes.
Selecting a suggestion replaces the field's text and calls `onChange`.
The edit participates in undo. Text editing and submission also work
when the user types a value outside the suggestions.

```jsx
import { Option, Select, TextInput } from "@jayess/gui";

function searchControls(state) {
  return <group w="240" h="100">
    <TextInput id="city" w={240} placeholder="City"
      suggestions={["Helsinki", "Stockholm", "Stavanger"]}
      onChange={(value = "") => { state.city = value; }} />
    <Select id="destination" y={44} w={240} autocomplete={true}
      value={state.destination}
      onChange={(value = "") => { state.destination = value; }}>
      <Option value="lis">Lisbon</Option>
      <Option value="osl">Oslo</Option>
    </Select>
  </group>;
}
```

An autocomplete `Select` shows labels while editing and returns the
chosen option's `value`. Escape, blur, and an unmatched submission
restore the committed label. Disabled rows stay visible when they match
the query. The pointer and arrow keys skip them during selection.

Use Up and Down to highlight a row, then press Enter or click to choose
it. Escape closes the suggestions and preserves freely typed text.
`rowHeight` and `maxRows` set the menu size. The menu shares scene
scrolling, and the highlighted row scrolls into view. Password fields
keep their masked editing behavior. [Select controls](gui-select.md)

Run `node custom-test/gui-autocomplete/run.js` to generate Rust, build
the probe, and check filtering, undo, and selection.
