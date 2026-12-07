# JSX-style scene markup

Write Skia scene tags directly in Jayess expressions. The compiler emits a typed markup value backed by XML, which you can pass to `canvas.renderScene` or `canvas.parseScene`.

```jsx
function makeScene(title, width) {
  return (
    <scene w={width} h="80" background="#17213a">
      <rectangle id="panel" w={width} h="72" corners="12" fill="#315fa3">
        {title}
      </rectangle>
    </scene>
  );
}

const surface = canvas.renderScene(makeScene("Ready & running", 240));
```

Use matching tags or self-closing tags, quoted attributes, and `{expression}` in attribute values or children. Interpolations evaluate once in source order. Strings, numbers, and booleans are escaped, and null contributes empty text. In child positions, markup values compose directly as elements. Write an ampersand directly when you want a literal ampersand.

An uppercase self-closing tag calls a Jayess function with one object containing the tag's attributes. The function must return markup. Use an ordinary function call in a child expression when you need to pass markup as an argument.

```jsx
function Panel({ title }) {
  return <rectangle w="160" h="48" fill="#315fa3">{title}</rectangle>;
}

const scene = <scene w="160" h="48"><Panel title="Hello & welcome"/></scene>;
```

The compiler checks markup structure and interpolation types. The Skia scene renderer validates element and attribute semantics.

[Generators can suspend in markup interpolations](generator-scene-markup.md), including component props.

Run `node custom-test/scene-markup/run.js` to build the native probe. It prints the generated XML and saves a Skia render in its `dist` directory.

Run `node custom-test/scene-components/run.js` to build and render a scene composed from a component and a typed child.
