import { defaultCompletionType, isCompletionExample } from "./completion-values.js";
import { isFunctionType, joinTypes, valueAlternatives } from "./value-types.js";
import { generatorResumeShapes } from "./generator-resume-shapes.js";

const defaultShapes = valueAlternatives(defaultCompletionType).filter((type) => type !== "null");

export function distinctCompletionShapes(types) {
  return [...new Map(types.map((type) => [JSON.stringify(type), type])).values()];
}

export const hasCursor = (type) => valueAlternatives(type).some((member) => member?.kind === "iterator");

export function cursorArgumentShapes(args, method) {
  const shapes = args.map((value) => {
    if (!hasCursor(value.type)) return undefined;
    const known = cursorCompletionShapes(value);
    return known.length === defaultShapes.length && known.every((type) => defaultShapes.includes(type)) ? undefined : known;
  });
  if (!shapes.some((entry) => entry !== undefined)) return undefined;
  return method ? [undefined, ...shapes] : shapes;
}

export function cursorArgumentKey(shapes) {
  return shapes && JSON.stringify(shapes.map((entry) => entry?.map((type) => JSON.stringify(type)).sort()));
}

export function cursorCompletionShapes(value) {
  if (!hasCursor(value.type)) return [];
  if (value.cursorShapes !== undefined) return value.cursorShapes;
  switch (value.kind) {
    case "generator":
      return value.completionShapes ?? defaultShapes;
    case "identifier":
      return value.binding?.cursorShapes ?? defaultShapes;
    case "generatorBindingCapture":
      return value.value ? cursorCompletionShapes(value.value) : defaultShapes;
    case "call":
      return value.target?.returnCursorShapes ?? value.calledCursorShapes ?? defaultShapes;
    case "optionalCall":
      return (value.generatorResume && generatorResumeShapes(value.receiver.type)) || defaultShapes;
    case "conditional":
      return distinctCompletionShapes([value.consequent, value.alternate].flatMap(cursorCompletionShapes));
    case "binary":
      return distinctCompletionShapes([value.left, value.right].flatMap(cursorCompletionShapes));
    default:
      return defaultShapes;
  }
}

export function rememberCursorBinding(binding, value, stable) {
  if (binding.mutable && (binding.staticName || !stable)) return;
  // Completion evidence belongs to the value, independent of the iterator's storage type.
  if (hasCursor(value.type)) binding.cursorShapes = cursorCompletionShapes(value);
  if (isFunctionType(value.type)) {
    const source = value.kind === "generatorBindingCapture" ? value.value : value;
    const callable = source.functionValue ?? source.boundMethod ?? source;
    binding.callCursorShapes = callable.returnCursorShapes ?? source.binding?.callCursorShapes;
  }
}

export function checkDelegatedGeneratorValue(expression, check) {
  check(expression.source);
  expression.completionShapes = cursorCompletionShapes(expression.source);
  return joinTypes(["null", ...expression.completionShapes]);
}

export function generatorCompletionAnalysis() {
  let active;
  function within(shapes, check) {
    const outer = active;
    active = shapes;
    try {
      return check();
    } finally {
      active = outer;
    }
  }
  return {
    root(expression, check) {
      const shapes = [];
      const type = within(shapes, check);
      expression.completionShapes = distinctCompletionShapes(shapes);
      return type;
    },
    closure(stage, check) {
      return stage ? check() : within(undefined, check);
    },
    record(type) {
      if (!active || type === undefined) return;
      active.push(...valueAlternatives(type).filter((member) => member !== "null" && isCompletionExample(member)));
    },
    forward(value) {
      if (active) active.push(...cursorCompletionShapes(value));
    },
  };
}
