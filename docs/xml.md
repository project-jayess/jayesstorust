# XML data

`jayess:xml` provides `parse(text)` and `stringify(node)`. Use
`transpileFile()` or `compileFile()` when parsing to include the Rust XML
parser. Formatting alone can emit standalone Rust.

An element has a `name`, an `attributes` object containing strings, and an ordered `children` array. A text child has a `text` field. Formatting accepts Jayess records or the dynamic tree returned by parsing. Use [JSON accessors](json-parse.md) to inspect that tree.

Parsing preserves mixed text and element order, decodes XML character references, and ignores comments and processing instructions. Formatting sorts attributes by name and escapes text and attribute values. The supported names use ASCII letters, digits, underscores, hyphens, and periods, with a letter or underscore first. DTDs, namespaced elements and attributes, malformed XML, and invalid node objects raise catchable exceptions.

Run `node custom-test/xml/run.js` to compare compiler modes and build the native probe. The executable in `custom-test/xml/dist/` prints `42` on success.

Run `node custom-test/xml/run-standalone.js` to build the XML data probe
through the standalone compiler.
