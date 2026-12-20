# Schema validation

`jayess:validate` checks parsed JSON and native JSON-compatible values. Native inputs use the existing JSON serialization rules, including finite numbers. Validation preserves the original value and its Jayess type.

| Builder | Rule |
| --- | --- |
| `string()`, `number()`, `boolean()`, `array()`, `object()` | Require the named JSON type. |
| `nullable(schema)` | Accept null or a matching value. A field using this schema is still required. |
| `optional(schema)` | Accept null, a missing object field, or a matching value. |
| `arrayOf(schema)` | Validate each array element. |
| `objectOf(shape)` | Validate the named fields and allow extra fields. |
| `strictObjectOf(shape)`, `config(shape)` | Validate the named fields and reject extra fields. |
| `oneOf(values)` | Require structural JSON equality with one of the array elements. |

`validate(schema, value)` returns `{ ok, value, errors }`, where `errors` is an iterable sequence of strings. Paths start at `$`, with field names and array indices appended as validation descends. Errors follow schema field order and array index order, with unknown keys reported in sorted order.

`assertValid(schema, value)` returns the original value on success. On failure it throws a Jayess string exception containing the first validation error.

Run `node custom-test/schema-validation/run.js` to build the native probe. It checks a valid configuration, prints four errors for an invalid configuration, and copies the executable into `custom-test/schema-validation/dist`.

Run `node custom-test/schema-validation/run-standalone.js` for the same
checks through the standalone compiler.
