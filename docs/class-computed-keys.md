# Computed class member names

Use `[expression]` to name a public instance or static field or method.
String literals, conditionals, and earlier `const` bindings in the same
module with known choices let the compiler reserve names in advance.
Other string expressions select the name at class definition.
[Unrestricted class keys](unrestricted-class-keys.md)

```js
class Score {
  ["base-points"] = 19;

  ["add-points"](points) {
    return this["base-points"] + points;
  }
}

function main() {
  const score = new Score();
  return score["add-points"](23);
}
```

At the class declaration, key expressions run once in source order before
static fields and blocks initialize. Instance construction reuses the names
from the class definition. Each possible name reserves a slot on its class
side, and duplicate declarations produce a diagnostic. A key with several
possible names also reserves those names across the inheritance chain.

```js
var ready = true;
const points = ready ? "score" : "pending";

class Round {
  [points] = 42;

  [ready ? "total" : "draft"]() {
    return this.score ?? this.pending ?? 0;
  }
}

function main() {
  const round = new Round();
  const total = round.total;
  return total?.() ?? 0;
}
```

Reads of unselected names return `null`. Instance field enumeration skips
unselected names. Direct calls evaluate their arguments and raise a Jayess
error if the method is absent. Writes require a present field. Method
values retain the receiver and can be called with `?.()`.

Use dot access for names spelled as identifiers and literal string brackets
for names such as `"add-points"`. Bracket access supports field reads and
writes, direct method calls, and public method values. Quoted keys beginning
with `#` address public members. Private names use lexical `#name` access.

Run `node custom-test/class-runtime-keys/run.js` to compare Rust from both
compiler modes and build the native probe. The executable in
`custom-test/class-runtime-keys/dist/` prints `42` after checking selection
order, reuse across instances, and inherited field and method access.
