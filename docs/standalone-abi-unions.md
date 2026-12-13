# Tagged unions in the standalone C ABI

Use an explicit `$union` descriptor in `exportParameters` and
`exportReturns`. Supply at least two distinct non-null alternatives.
Include `"null"` to make tag zero available.

```json
{
  "jayess": {
    "projectKind": "shared-library",
    "catchExportErrors": true,
    "exportParameters": { "choice": [{ "$union": ["boolean", "string", "null"] }] },
    "exportReturns": { "choice": { "$union": ["boolean", "string", "null"] } }
  }
}
```

The header declares the constants for each layout. Non-null tags follow
the order in the descriptor and select the corresponding `variant_N`
field. Zero-initialize the other fields. For outputs, the compiler checks
the result against the declared shapes, including nested field names and
element types. Exactly one alternative must match.

Checked exports return an error status for an invalid tag or an unmatched
or ambiguous result. Direct exports require valid tags and a unique match.
Release each result once with the generated release function. It frees
only the active alternative or the checked error buffer.

Run `node custom-test/standalone-abi-unions/run.js` to build a native
host under `dist/` that exercises both library configurations.
