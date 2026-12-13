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

An uppercase tag calls a Jayess function with one object containing the tag's attributes. The function must return markup. Paired tags also pass the enclosed content as a typed `children` prop. Self-closing tags accept attributes as props, including an explicit `children` prop.

```jsx
function Panel({ children }) {
  return <group w="160" h="48">{children}</group>;
}

const labels = [<text id="first" w="160" h="24">Hello & welcome</text>,
  <text id="second" y="24" w="160" h="24">Ready</text>];
const scene = <scene w="160" h="48"><Panel>{labels}</Panel></scene>;
```

Interpolate lists of markup in child positions to repeat elements. Fixed arrays, resizable arrays, and immutable sequences can contain markup, null, or nested lists of the same kinds. Children keep the IDs written by the app. Use distinct IDs for elements you want to address individually.

The compiler checks markup structure and interpolation types. The Skia scene renderer validates element and attribute semantics.

[JSX handler props](scene-input.md#jsx-handler-props) attach typed callbacks to an element when the scene is drawn.

[Generators can suspend in markup interpolations](generator-scene-markup.md), including component props.

Run `node custom-test/scene-markup/run.js` to build the native probe. It prints the generated XML and saves a Skia render in its `dist` directory.

Run `node custom-test/scene-components/run.js` to build and render a scene composed from a component and a typed child.

Run `node custom-test/scene-children/run.js` to build a native probe that renders a component with conditional and repeated children and saves `children.png`.
