# Numeric operations

Import helpers from `jayess:math`. Standard Rust `f64` operations implement them, so generated projects need no extra Cargo dependency.

| Function | Result |
| --- | --- |
| `abs(value)` | Absolute value |
| `floor(value)`, `ceil(value)` | Round toward negative or positive infinity |
| `round(value)` | Round to the nearest integer, with halfway values rounded away from zero |
| `min(first, ...values)`, `max(first, ...values)` | Smallest or largest value. Supply at least one argument. |
| `sqrt(value)` | Square root, or `null` for negative input |
| `pow(base, exponent)` | Floating-point power |

The compiler checks argument counts and requires numbers. Arguments are evaluated once in source order.

The [exponentiation operator](exponentiation.md) uses the same numeric operation as `pow`.
