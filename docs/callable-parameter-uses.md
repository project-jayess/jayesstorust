# Callable parameter inference from usage

Jayess can infer a bare parameter of a standalone named function value, anonymous function, or arrow when the body passes it directly to a callable with a known string, number, boolean, or byte-buffer parameter. Numeric operators also supply numeric evidence. For example, storing `(text) => trim(text)` infers a string parameter from the imported `trim` signature.

The compiler respects local shadowing and reports conflicting requirements at the conflicting use. This pass considers unassigned identifier parameters and direct uses in the callable body. An expected signature or default expression takes precedence, and bare parameters without supported evidence retain the numeric default.

Run `node custom-test/callable-parameter-uses/run.js` to compare both compiler modes and build the native probe. Its executable prints `42`.
