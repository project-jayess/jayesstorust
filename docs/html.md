# HTML construction

Import these helpers from `jayess:html`. The helpers produce strings in both compiler modes.

- `escapeText(text)` escapes ampersands and angle brackets for HTML text nodes.
- `escapeAttribute(text)` also escapes single and double quotes for quoted attribute values.
- `fragment(children)` concatenates an array of rendered child strings in order.
- `tag(name, attributes, children)` builds a paired tag. It sorts attribute names and escapes their string values. Names must be nonempty and contain only ASCII letters, digits, colons, underscores, or hyphens.

Use `escapeText` for plain text before passing it as a child. Child strings are inserted verbatim. See [subset sanitization](html-sanitize.md) for the allow-list pass for Jayess-generated fragments.

Run `node custom-test/html/run.js` to verify both compiler modes and build the native probe. It prints `42` and saves the executable in `custom-test/html/dist/`.
