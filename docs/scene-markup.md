# JSX markup

Jayess lowers JSX syntax to a typed, XML-backed markup value. Use matching or
self-closing tags and quoted attributes. Attribute expressions accept strings,
numbers, booleans, and null. Scalar values are escaped and null contributes
empty text. Interpolations evaluate once in source order.

```jsx
import { print } from "jayess:console";

function Panel({ title, children }) {
  return <section title={title}>{children}</section>;
}

function main() {
  const rows = [<item>Open</item>, <item>{"A & B"}</item>];
  const page = <Panel title="Tasks">{rows}</Panel>;
  print(page);
  return 0;
}
```

Uppercase tags call a Jayess function with one props record. The function
returns markup. Paired tags supply their enclosed content as the `children`
prop. Self-closing components can receive `children` explicitly. Child markup
and collections of markup are inserted in order. Text children are escaped.

Use `xml.isMarkup(value)` to narrow a value and `xml.parse(value)` to read the
element tree. [XML module](xml.md) · [Generator interpolations](generator-scene-markup.md)

Run `node custom-test/standalone-jsx/run.js` to verify component props, nested
children, and escaping in an executable.
