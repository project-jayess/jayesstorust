import { hasNumericSignature } from "./function-signature.js";
import { arrayType, isAggregateType, isNullableType, isUnionType, joinTypes, nullable, recordType } from "./value-types.js";
import { nativeIntegerAbi } from "../modules/native-integer-abi.js";

const containerKinds = new Map([["$sequence", "sequence"], ["$vector", "vector"], ["$dictionary", "dictionary"]]);

const parameterTypes = new Map([
  ["number", "number"], ["boolean", "boolean"], ["null", "null"],
  ["number?", nullable("number")], ["boolean?", nullable("boolean")],
  ["string", "string"], ["bytes", "bytes"],
  ["string?", nullable("string")], ["bytes?", nullable("bytes")],
]);

function parameterShape(type, active = new Set()) {
  if (typeof type === "string") return parameterTypes.get(type);
  if (!type || typeof type !== "object" || active.has(type)) return undefined;
  const array = Array.isArray(type);
  if (!array && ![Object.prototype, null].includes(Object.getPrototypeOf(type))) return undefined;
  active.add(type);
  try {
    if (!array && Object.keys(type).length === 1 && Object.hasOwn(type, "$nullable")) {
      const inner = parameterShape(type.$nullable, active);
      return isAggregateType(inner) || isUnionType(inner) || [...containerKinds.values()].includes(inner?.kind)
        ? nullable(inner) : undefined;
    }
    if (!array && Object.keys(type).length === 1 && Object.hasOwn(type, "$union")) {
      if (!Array.isArray(type.$union)) return undefined;
      const alternatives = [...type.$union].map((item) => parameterShape(item, active));
      if (alternatives.includes(undefined)) return undefined;
      const union = joinTypes(alternatives);
      return isUnionType(isNullableType(union) ? union.inner : union) ? union : undefined;
    }
    const collection = !array && Object.keys(type).length === 1 &&
      [...containerKinds.keys()].find((key) => Object.hasOwn(type, key));
    if (collection) {
      const item = parameterShape(type[collection], active);
      if (!item) return undefined;
      return { kind: containerKinds.get(collection), element: item };
    }
    const fields = (array ? [...type].map((value, index) => [index, value]) : Object.entries(type))
      .map(([name, value]) => [name, parameterShape(value, active)]);
    if (fields.some(([, field]) => !field)) return undefined;
    return array ? arrayType(fields.map(([, field]) => field)) : recordType(fields);
  } finally {
    active.delete(type);
  }
}

export function prepareNativeExports(module, { exportParameters = {}, exportReturns = {} } = {}) {
  const location = { offset: 0 };
  for (const [option, fields, expected] of [
    ["exportParameters", exportParameters, "parameter type arrays"],
    ["exportReturns", exportReturns, "scalar return types"],
  ]) {
    if (!fields || typeof fields !== "object" || Array.isArray(fields)) {
      throw new TypeError(`${option} must map exported names to ${expected}`);
    }
    for (const name of Object.keys(fields)) {
      if (!module.exportsByName.has(name)) module.fail(location, `Unknown shared-library export '${name}'`);
    }
  }
  module.nativeExports = new Map();
  for (const [name, fn] of module.exportsByName) {
    if (!fn.specialize) module.fail(location, `Export '${name}' must be a Jayess function for the native ABI`);
    if (fn.classRole) module.fail(location, `Class export '${name}' is only supported in Jayess modules`);
    const explicit = Object.hasOwn(exportParameters, name);
    if (!explicit && !hasNumericSignature(fn)) {
      module.fail(location, `Export '${name}' requires an explicit exportParameters signature for patterns, defaults, or rest parameters`);
    }
    const parameters = explicit ? exportParameters[name] : fn.parameters.map(() => "number");
    const shapes = argumentShapes(fn.parameters, parameters, (message) => module.fail(location, `Export '${name}' ${message}`));
    const declared = Object.hasOwn(exportReturns, name) ? exportReturns[name] : undefined;
    const result = nativeIntegerAbi(declared);
    const expectedReturn = parameterTypes.get(declared);
    if (Object.hasOwn(exportReturns, name) && !result && !expectedReturn) {
      module.fail(location, `Export '${name}' requires a supported scalar descriptor in exportReturns`);
    }
    module.nativeExports.set(name, {
      fn: fn.specialize(shapes.map(({ type }) => type)),
      parameters: shapes.map(({ integer }) => integer),
      result,
      expectedReturn,
    });
  }
}

function argumentShapes(parameters, descriptors, fail) {
  const minimum = parameters.findLastIndex(({ fallback, rest }) => !rest && fallback === null) + 1;
  const maximum = parameters.at(-1)?.rest ? Infinity : parameters.length;
  const shapes = Array.isArray(descriptors) ? [...descriptors].map((descriptor) => {
    const integer = nativeIntegerAbi(descriptor);
    const type = integer?.valueType ?? parameterShape(descriptor);
    return { type, integer };
  }) : null;
  if (!shapes || shapes.length < minimum || shapes.length > maximum || shapes.some(({ type }) => !type)) {
    const arity = minimum === maximum ? minimum : maximum === Infinity ? `at least ${minimum}` : `${minimum} to ${maximum}`;
    fail(`requires ${arity} parameter types using supported scalars or fixed aggregate shapes`);
  }
  return shapes;
}
