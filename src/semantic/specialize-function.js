import { parameterStatements } from "./parameter-statements.js";
import { resolveBindings } from "./resolve-bindings.js";
import { sameType } from "./value-types.js";
import { hasNumericSignature, numericVariant } from "./function-signature.js";
import { scalarReturnSummary } from "./infer-scalar-call.js";
import { callableParameterTypes } from "./callable-parameters.js";
import { inferRecursiveSeed } from "./recursive-seed.js";
import { resolveRecursiveSignatures } from "./recursive-signature-inference.js";

export function registerSpecializations(fn, symbols, scope, fail) {
  const variants = [];
  fn.inferScalarReturn = scalarReturnSummary(fn, symbols, scope);
  fn.inferRecursiveReturn = scalarReturnSummary(fn, symbols, scope, undefined, { recursiveEvidence: true });
  const outer = {
    shadows: (name) => scope.bindings.has(name),
    lookup: (name) => scope.bindings.get(name)?.type,
  };
  fn.callableParameterTypes = (expected, node, diagnose, active) =>
    callableParameterTypes(fn.parameters, expected, node, diagnose, { outer, symbols, active, body: fn.body });
  fn.variants = variants;
  fn.specialize = (types, inference, variadic) => inference ? specialize(types, inference, variadic)
    : resolveRecursiveSignatures((pass) => specialize(types, pass, variadic), fail, fn.name);

  function specialize(actualTypes, inference, variadic) {
    const previous = variants.find(({ argumentTypes, variadic: other }) =>
      other?.minimum === variadic?.minimum &&
      argumentTypes.length === actualTypes.length && argumentTypes.every((type, index) => sameType(type, actualTypes[index])));
    if (previous) return previous;
    const diagnose = inference.failWith(fail);
    if (variants.some((variant) => !variant.returnType && Boolean(variant.variadic) === Boolean(variadic))) {
      diagnose(fn.name, "Recursive calls must preserve argument types");
    }
    const suffix = variants.length ? `_${variants.length}` : "";
    const { parameters, body } = structuredClone({ parameters: fn.parameters, body: fn.body });
    const variant = {
      name: fn.name, rustName: fn.rustName + suffix, rustPath: fn.rustPath + suffix,
      argumentTypes: actualTypes, params: [], body: [...parameterStatements(parameters, actualTypes, variadic), ...body],
      variadic, inferRecursiveSeed: () => inferRecursiveSeed(fn, actualTypes, variadic),
    };
    variants.push(variant);
    inference.track(fn, variant);
    const assumption = { fn, argumentTypes: actualTypes, type: inference.findAssumption(variant)?.returnType };
    variant.returnType = resolveBindings(variant, symbols, diagnose, scope, assumption, inference);
    return variant;
  }
}

export function completeSpecializations(module) {
  for (const fn of module.functions) {
    if (!fn.classRole && !fn.variants.length && hasNumericSignature(fn)) numericVariant(fn);
  }
}
