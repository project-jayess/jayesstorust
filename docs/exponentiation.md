# Exponentiation

Use `base ** exponent` to raise a number to a power. The operator uses
the same floating-point operation as `pow(base, exponent)` from
`jayess:math`. Both operands must be numbers and run once, left to right.

Exponentiation binds more tightly than multiplication and groups from
the right. For example, `2 * 3 ** 2` is `18`, and `2 ** 3 ** 2` is
`2 ** (3 ** 2)`, or `512`. Use parentheses around a base that starts
with a unary operator, as in `(-2) ** 2`. To negate the result, write
`-(2 ** 2)`. An exponent can be negative, as in `2 ** -1`.

Run `node custom-test/exponentiation/run.js` to compare transpile-only
and native-build output and run the executable. The probe prints `42`
and saves its executable under `custom-test/exponentiation/dist/`.
