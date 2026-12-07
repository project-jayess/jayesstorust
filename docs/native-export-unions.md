# Tagged unions in shared libraries

Use `{ $union: ["boolean", "string", "null"] }` in `exportParameters`
to pass a value with multiple possible types. A union needs at least two
distinct non-null types. The compiler also emits tagged layouts for
inferred union returns and unions nested in supported ABI shapes.

The generated C header declares tag constants beside each struct. Use
the constant for that input or result layout, such as
`JayessReturn_choice_Tag_String`. Compound alternatives use names such
as `JayessReturn_choice_Tag_Variant_2`, with a comment describing the
type. The constants leave the ABI's `size_t` tag field unchanged. A
nonzero tag selects the field with the matching number, such as
`variant_2` for tag 2. Tag zero represents null when the header lists
that alternative. Set the tag and initialize the matching field. Zero
the remaining fields. Use the header for the tag mapping, since it
follows the compiler's normalized type order.

With [status returns](native-export-status.md), an invalid input tag
produces an error status. Release an owned result once with the function
declared in the header. It frees only the selected value, or the error
message if the call returned an error.

Run `node custom-test/shared-library-status/run.js` to verify both
compiler modes and test boolean, UTF-8, null, and invalid tags. When
Clang is available, the automated test also checks a C caller that
includes the generated header and uses the tag constants.
