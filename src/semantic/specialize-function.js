import { parameterStatements } from "./parameter-statements.js";
import { resolveBindings } from "./resolve-bindings.js";
import { sameType } from "./value-types.js";
import { hasNumericSignature, numericVariant } from "./function-signature.js";
import { scalarReturnSummary } from "./infer-scalar-call.js";
import { callableParameterTypes } from "./callable-parameters.js";
import { inferRecursiveSeed } from "./recursive-seed.js";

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
  fn.specialize = (actualTypes) => {
    const previous = variants.find(({ argumentTypes }) =>
      argumentTypes.length === actualTypes.length && argumentTypes.every((type, index) => sameType(type, actualTypes[index])));
    if (previous) return previous;
    if (variants.some((variant) => !variant.returnType)) {
      fail(fn.name, "Recursive calls must preserve argument types");
    }
    const suffix = variants.length ? `_${variants.length}` : "";
    const { parameters, body } = structuredClone({ parameters: fn.parameters, body: fn.body });
    const variant = {
      name: fn.name, rustName: fn.rustName + suffix, rustPath: fn.rustPath + suffix,
      argumentTypes: actualTypes, params: [], body: [...parameterStatements(parameters, actualTypes), ...body],
      inferRecursiveSeed: () => inferRecursiveSeed(fn, actualTypes),
    };
    variants.push(variant);
    variant.returnType = resolveBindings(variant, symbols, fail, scope);
    delete variant.returnEvidence;
    delete variant.inferRecursiveSeed;
    if (variant.recursiveReturn && !sameType(variant.returnType, variant.recursiveReturn)) {
      fail(fn.name, "Recursive return inference requires a stable result type; establish a matching base-case return");
    }
    return variant;
  };
}

export function completeSpecializations(module) {
  for (const fn of module.functions) {
    if (!fn.variants.length && hasNumericSignature(fn)) numericVariant(fn);
  }
}
