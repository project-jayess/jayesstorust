# Standalone JSX markup

The standalone compiler lowers JSX elements and components to XML-backed markup
values. Lowercase tags create elements, and uppercase tags call a function
with one props record. Nested component children arrive in the `children`
prop. Child markup and collections of markup retain their order. Text and
scalar attribute values are escaped when building the output.

```js
import { print } from "jayess:console";
import { parse, stringify } from "jayess:xml";

function Panel({ title, children }) {
  return <section title={title}>{children}</section>;
}

function main() {
  const page = <article><Panel title="Notes"><text>{"A & B"}</text></Panel></article>;
  print(stringify(parse(page)));
}
```

`xml.isMarkup` recognizes the typed markup value. Element attributes accept
scalar expressions. Component props are passed to the component function.
[JSX markup](scene-markup.md)

```powershell
node custom-test/standalone-jsx/run.js
.\custom-test\standalone-jsx\dist\standalone_jsx.exe
```

The probe checks nested components, child collections, escaped text and
attributes. It compares Rust-only and compiled projects
and prints `42` after passing.
