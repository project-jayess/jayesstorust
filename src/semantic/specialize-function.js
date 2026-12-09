import { parameterStatements } from "./parameter-statements.js";
import { resolveBindings } from "./resolve-bindings.js";
import { sameType } from "./value-types.js";
import { hasNumericSignature, numericVariant } from "./function-signature.js";
import { scalarReturnSummary } from "./infer-scalar-call.js";
import { callableParameterTypes } from "./callable-parameters.js";
import { inferRecursiveSeed } from "./recursive-seed.js";
import { resolveRecursiveSignatures } from "./recursive-signature-inference.js";
import { cursorArgumentKey } from "./generator-completion-analysis.js";
import { checkingClassInitializer } from "./class-layout-inference.js";

export function registerSpecializations(fn, symbols, scope, fail) {
  const variants = [];
  fn.inferScalarReturn = scalarReturnSummary(fn, symbols, scope);
  fn.inferRecursiveReturn = scalarReturnSummary(fn, symbols, scope, undefined, { recursiveEvidence: true });
  const outer = {
    shadows: (name) => scope.bindings.has(name),
    lookup: (name) => scope.bindings.get(name)?.type,
  };
  fn.callableParameterTypes = (expected, node, diagnose, active, receiver) => {
    const parameters = receiver ? fn.parameters.slice(1) : fn.parameters;
    const receiverScope = receiver ? {
      shadows: (name) => name === "this" || outer.shadows(name),
      lookup: (name) => name === "this" ? receiver : outer.lookup(name),
    } : outer;
    return callableParameterTypes(parameters, expected, node, diagnose, { outer: receiverScope, symbols, active, body: fn.body });
  };
  fn.variants = variants;
  fn.specialize = (types, inference, variadic, cursorArguments) =>
    inference ? specialize(types, inference, variadic, cursorArguments)
      : resolveRecursiveSignatures((pass) => specialize(types, pass, variadic, cursorArguments), fail, fn.name);

  function specialize(actualTypes, inference, variadic, cursorArguments) {
    const analysisOnly = Boolean(fn.analysisOnly || checkingClassInitializer(inference));
    if (inference.erasedCursorArguments.has(fn)) cursorArguments = undefined;
    const cursorKey = cursorArgumentKey(cursorArguments);
    const sameLayout = (variant) => {
      const { argumentTypes, variadic: other } = variant;
      return Boolean(variant.analysisOnly) === analysisOnly && other?.minimum === variadic?.minimum &&
        argumentTypes.length === actualTypes.length && argumentTypes.every((type, index) => sameType(type, actualTypes[index]));
    };
    const previous = variants.find((variant) => variant.cursorKey === cursorKey && sameLayout(variant));
    if (previous) return previous;
    const recursive = variants.find((variant) => !variant.returnType && sameLayout(variant));
    if (recursive) {
      inference.eraseCursorArguments(fn);
      return recursive;
    }
    const diagnose = inference.failWith(fail);
    if (variants.some((variant) => !variant.returnType && Boolean(variant.analysisOnly) === analysisOnly &&
        Boolean(variant.variadic) === Boolean(variadic))) {
      diagnose(fn.name, "Recursive calls must preserve argument types");
    }
    const suffix = variants.length ? `_${variants.length}` : "";
    const { parameters, body } = structuredClone({ parameters: fn.parameters, body: fn.body });
    const variant = {
      name: fn.name, rustName: fn.rustName + suffix, rustPath: fn.rustPath + suffix,
      analysisOnly,
      argumentTypes: actualTypes, params: [], body: [...parameterStatements(parameters, actualTypes, variadic, cursorArguments), ...body],
      variadic, cursorKey, inferRecursiveSeed: () => inferRecursiveSeed(fn, actualTypes, variadic),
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
