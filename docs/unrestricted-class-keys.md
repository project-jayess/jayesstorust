# Unrestricted class keys

Any expression of type `string` can name a public instance or static field
or method. It runs once at class definition. Jayess evaluates the keys in
source order, checks for duplicate names, and then initializes static
fields and blocks. Possible names of finite computed members are reserved
across inheritance. A runtime collision with a reserved or selected name
raises a Jayess error.

```js
function name(part) {
  return `score-${part}`;
}

const pointsKey = name("points");
const addKey = name("add");

class Score {
  [pointsKey] = 19;

  [addKey](amount) {
    return (this[pointsKey] ?? 0) + amount;
  }
}

function main() {
  const score = new Score();
  const add = score[addKey];
  return add?.(23) ?? 0;
}
```

Fields keep their inferred types in Rust. Bracket lookup, direct calls,
and inherited lookup including `super[key]` use the stored names. Reading
a missing name returns `null`. A call checks its arguments against possible
callable targets. Reusing the same immutable module binding as the class key
lets the compiler select that member's type, including across imports.

Instance enumeration, JSON serialization, and destructuring use the
selected field names. Object rest with unrestricted keys returns a mutable
object whose element type covers the remaining fields. Object spread
continues to require a fixed shape.

Run `node custom-test/class-unrestricted-keys/run.js` to compare Rust from
both modes and build the native probe. The executable in
`custom-test/class-unrestricted-keys/dist/` prints `42`. Pass an argument
to the executable to change the suffix of the field name at runtime.
