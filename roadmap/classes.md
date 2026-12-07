# Classes and inheritance

The [language matrix](../docs/feature-matrix.md) tracks Rust support. Port classes in slices that carry the syntax through semantic analysis, ownership, emission, and executable validation.

## Construction and dispatch

- Start with named class declarations, `new`, constructors, instance fields and methods, static fields and methods, and an explicit receiver. Initialize instance fields on each new instance.
- Allow a single base that resolves to a Jayess class. A derived constructor calls `super(...)` once, before using `this`. The original first slice required it to be the first statement. A synthesized zero-argument call requires a base with no required arguments.
- Allocate one derived instance. Initialize base fields and run the base constructor on that instance, then initialize derived fields and continue the derived constructor.
- Look up instance fields on the instance before searching the class and base method tables. Calls through `super.method(...)` start lookup at the base and bind the resulting method to the original instance.
- Extend class-side inheritance separately. A class's own public static members take precedence over base members. Static `super` begins at the base class. Port computed `super[expr]` reads and calls using the same lookup rules. Keep assignment to `super` properties outside this surface.

## Class definition and private members

- Evaluate computed member keys once during class definition in source order. Reuse those keys for new instances. Run static field initializers and static blocks in one source-ordered sequence after the base class has finished initializing.
- Static blocks can observe earlier class-side work by class name. Define class-side receiver behavior separately from static block ordering.
- Resolve `#name` by the declaring class, including access to another instance of that class from within its body. Reject duplicate private field or method names in the same class. A derived class can have its own private name with the same spelling.
- Keep private instance storage on the instance and private static storage on the declaring class. Public key enumeration and `super` access expose only public members. Land private instance fields and methods before private static fields and methods.

## Callable members

Reuse the async task and generator models for async methods and generator methods after the ordinary class receiver and ownership rules are established. Cover receiver identity across suspension and inherited dispatch. Constructors stay synchronous. An explicit async factory can return a task that eventually supplies an instance. [Async roadmap](async.md) · [Generator roadmap](generators.md)
