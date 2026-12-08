# Classes and inheritance

The [language matrix](../docs/feature-matrix.md) tracks Rust support. Port classes in slices that carry the syntax through semantic analysis, ownership, emission, and executable validation.

## Construction and dispatch

- [Named classes](../docs/classes.md) have `new`, constructors, initialized public instance fields, and direct instance methods. [Field initializers](../docs/class-field-initializers.md) can read earlier fields through `this`. Calls to instance methods during initialization and first-class method values remain planned.
- Allow a single base that resolves to a Jayess class. A derived constructor calls `super(...)` once, before using `this`. The original first slice required it to be the first statement. A synthesized zero-argument call requires a base with no required arguments.
- Allocate one derived instance. Initialize base fields and run the base constructor on that instance, then initialize derived fields and continue the derived constructor.
- Look up instance fields on the instance before searching the class and base method tables. Calls through `super.method(...)` start lookup at the base and bind the resulting method to the original instance.
- Extend class-side inheritance separately. A class's own public static members take precedence over base members. Static `super` begins at the base class. Port computed `super[expr]` reads and calls using the same lookup rules. Keep assignment to `super` properties outside this surface.

## Class definition and private members

- [Static fields, methods, and blocks](../docs/class-statics.md) support simple public names. Fields and blocks run in source order. Static code can access the declaring class by name or through `this`.
- Evaluate computed member keys once during class definition in source order. Reuse those keys for new instances. When inheritance is available, run a derived class's static field initializers and blocks after the base class has finished initializing.
- [Private fields](../docs/class-private-fields.md) and [private methods](../docs/class-private-methods.md) resolve `#name` in the declaring class and check the receiver's identity. Preserve independent names across inherited classes.
- Keep future private static storage on the declaring class and check lexical access. Preserve one namespace for private field and method names. Public key enumeration and `super` access expose only public members.

## Callable members

[Generator and async methods](../docs/class-method-suspension.md) retain their selected receiver through the existing cursor and task models. Extend this behavior to inherited dispatch once base classes are available. Constructors stay synchronous. An explicit async factory can return a task that eventually supplies an instance. [Async roadmap](async.md) · [Generator roadmap](generators.md)
