# URL helpers

Import these helpers from `jayess:url`. They perform string operations on URL parts in both compiler modes.

- `parse(text)` returns string fields `scheme`, `host`, `path`, `query`, and `fragment`. Missing parts are empty strings. The host field preserves the authority text, including a port.
- `format(parts)` assembles these fields. Missing or null fields act as empty strings. A host with an empty path gets a trailing slash. Empty query and fragment markers are omitted.
- `joinPath(base, path)` replaces the path when it starts with `/`, or appends it to the base path's directory otherwise. It preserves the base query and fragment and leaves dot segments literal.
- `getQuery(url, key)` returns the first matching raw value or `null`. A matching key without an equals sign has an empty value.
- `setQuery(url, key, value)` replaces the first matching pair or appends a new pair. Later duplicates are preserved. Supply encoded keys and values when they contain query delimiters. Percent encoding is available through [`jayess:encoding`](encoding.md).

Run `node custom-test/url/run.js` to verify both compiler modes and build the native probe. It prints `42` and saves the executable in `custom-test/url/dist/`.
