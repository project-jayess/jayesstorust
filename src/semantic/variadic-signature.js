import { isFunctionType } from "./value-types.js";

export function callableSignature(parameters, types, expected) {
  if (isFunctionType(expected) || !parameters.at(-1)?.rest) return { types };
  const fixed = parameters.length - 1;
  const restMinimum = types.length - fixed;
  const required = parameters.slice(0, fixed).findLastIndex(({ fallback }) => fallback === null) + 1;
  return {
    types: [...types.slice(0, fixed), { kind: "vector", element: "number", restMinimum }],
    variadic: { minimum: restMinimum ? fixed + restMinimum : required },
  };
}

export function callableArgumentType(type, index) {
  if (!type.variadic) return type.parameters[index];
  return index < type.parameters.length - 1 ? type.parameters[index] : type.parameters.at(-1).element;
}

export function callableArityError(type, args) {
  const spread = args.findIndex(({ minimumCount }) => minimumCount !== undefined);
  if (spread !== -1) {
    if (!type.variadic) return "requires a fixed array or a variadic target for call spread";
    if (spread < type.parameters.length - 1) return "requires fixed arguments before a runtime spread";
  }
  const count = args.reduce((sum, arg) => sum + (arg.minimumCount ?? 1), 0);
  if (type.variadic ? count >= type.variadic.minimum : count === type.parameters.length) return undefined;
  const expected = type.variadic ? `at least ${type.variadic.minimum}` : type.parameters.length;
  return `expects ${expected} arguments, got ${spread === -1 ? "" : "at least "}${count}`;
}
