# Scene markup in collections and generator completions

Use inline scene markup as a map key, map value, or set member. Collection comparisons use the serialized markup text within the markup type. Separately constructed fragments with the same text compare equal, and a plain string with the same text remains a separate key or member.

Use `isMarkup(value)` from `jayess:xml` to narrow a retrieved collection value. The narrowed result can be used as child markup in another scene or passed to the canvas scene API.

To retrieve markup from a completed generator, pass any markup fragment as the second argument to `iterator.completion(handle, example)`. The example selects the markup type. The returned fragment retains its own text.

Run `node custom-test/collections-markup/run.js` to compare transpile-only output with the native build. The probe prints `42` and saves the executable under `custom-test/collections-markup/dist/`.
