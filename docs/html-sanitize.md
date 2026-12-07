# HTML subset sanitization

`sanitizeSubset(markup)` from `jayess:html` applies a narrow allow-list to Jayess-generated HTML fragments. It preserves exact lowercase opening and closing tags for `a`, `p`, `ul`, `li`, `pre`, `code`, and `h1` through `h6`. Other markup is escaped as text.

An opening anchor may include one double-quoted `href`. Accepted targets begin with `http://`, `https://`, `mailto:`, `#`, or a single `/`. Links containing whitespace, control characters, backslashes, or angle brackets are escaped. Existing entity references are treated as literal text, and accepted attribute values are escaped on output.

The helper operates on exact fragment syntax and leaves tag balancing to the caller. Use a browser-aware sanitizer for general untrusted HTML.

Run `node custom-test/html-sanitize/run.js` to verify both compiler modes and build the native probe. It prints `42` and saves the executable in `custom-test/html-sanitize/dist/`.
