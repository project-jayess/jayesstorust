# Compiler architecture

The compiler tokenizes and parses each source file, resolves lexical bindings and function calls, checks expression and return types, and emits Rust. Each resolved binding maps to a distinct Rust local even when nested blocks shadow a name. Syntax and semantic diagnostics include source locations. [Lexer](../src/lexer.js) · [Parser](../src/parser.js) · [Binding analysis](../src/semantic/resolve-bindings.js) · [Rust emitter](../src/rust/emit-entry.js)

The file API resolves a closed dependency graph before analyzing functions. Direct calls select Rust specializations by argument shape. One reachability pass follows resolved call edges to select specializations, then the emitter writes a separate Rust file for each selected module. [Module resolution](module-resolution.md) · [Function parameters](functions.md)

Partial declarations are assembled in their owning module before normal class
analysis. The merge carries each member's source location into diagnostics.
Directory discovery supplements those declarations during file graph resolution.
[Partial classes](partial-classes.md)

## Scope ownership

Scalars use Rust locals. Strings, fixed-shape aggregates, and callable values have reference-counted owners. Returning a local transfers its owner. Aliases and aggregate slots hold their own references. Arrays, objects, and closures compare by allocation identity. [Array and object rules](aggregates.md)

When multiple value types can reach an expression, the compiler represents those alternatives with nested Rust `Result` types. Nullable values use `Option`. Reads, conditional branches, and returns share one conversion path that preserves the selected type and its ownership. A `var` can receive any alternative in its inferred type.

Binding analysis records references crossing closure boundaries. Immutable captures are copied or shared according to value type. Mutable captures use shared cells so all closures observe changes to the original binding, including after scope exit. The current subset rejects mutable captures that can hold closures, including objects containing closures. This prevents reference cycles through those cells while general cyclic value ownership remains open.
