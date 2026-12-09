import { bindingTargets, declarationTargets } from "../ast/binding-targets.js";

export function startsAsyncPrefix(cursor) {
  return cursor.current.text === "async" && !cursor.lineBreakBetween(cursor.current, cursor.peek(1));
}

export function startsAsyncFunction(cursor) {
  return startsAsyncPrefix(cursor) && cursor.peek(1).text === "function";
}

export function withAsyncGenerator(cursor, enabled, read) {
  const previous = cursor.asyncGenerator;
  cursor.asyncGenerator = enabled;
  try {
    return read();
  } finally {
    cursor.asyncGenerator = previous;
  }
}

export function wrapAsyncBody(cursor, body, parameters, offset, asyncGenerator = false) {
  const names = new Set(parameters.flatMap(({ pattern }) => [...bindingTargets(pattern)].map(({ target }) => target.name)));
  for (const statement of body) {
    for (const target of declarationTargets(statement)) {
      if (names.has(target.name)) cursor.failAt(target.offset, `Duplicate binding '${target.name}'`);
    }
  }
  const closure = { kind: "closure", parameters: [], body, offset, asyncBody: true, asyncGenerator };
  const kind = asyncGenerator ? "asyncGenerator" : "asyncTask";
  return [{ kind: "return", value: { kind, closure, offset }, offset }];
}
