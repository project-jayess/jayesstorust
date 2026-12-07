# Defaults on first-class callables

When a named function becomes a value or an arrow function is assigned without an expected signature, the compiler can infer a parameter type from a standalone default such as a string, boolean, or arithmetic expression.

```js
const choose = (enabled = true) => enabled ? 42 : 0;
const defaultResult = choose(null);
const explicitResult = choose(false);
```

An inferred default gives the parameter a nullable input type. Pass an explicit `null` to evaluate the default, or pass a value of the inferred type to use that value directly. Calls through the resulting function value use a fixed argument count, including optional calls such as `choose?.(null)`.

Default inference can read earlier parameter bindings, including names introduced by destructuring and parameters initialized by another default. For example, `(text = "ready", label = text) => label` infers nullable strings for both inputs. Closures can also infer defaults from captured bindings and their fixed fields. The default reads the capture at call time. Parameters shadow captures of the same name throughout the parameter list.

Named function values infer defaults using the bindings and imports of the module that declared the function, including when the caller is in another module. Calls in default expressions can contribute a result type when the compiler can infer it, such as a typed standard-library call, a scalar-returning named function, or a callable with a known signature. Recursive or otherwise unresolved default types still require an expected signature.

Run `node custom-test/callable-default-inference/run.js` to verify named function values, arrows, and optional calls. The probe checks matching source-only output and saves the native executable in its `dist` directory.

Run `node custom-test/callable-parameter-scope/run.js` to verify defaults that use earlier parameters.

Run `node custom-test/callable-capture-defaults/run.js` to verify defaults that read captured strings and object fields.

Run `node custom-test/callable-module-defaults/run.js` to verify defaults that depend on module bindings and calls.
