import { lowerClassFields } from "./lower-class-fields.js";

const identifier = (name, offset) => ({ kind: "identifier", name, offset });
const returning = (value, offset) => ({ kind: "return", value, offset });

export function lowerClass(declaration, fail) {
  const { name, fields, constructor, methods, classIdentity } = declaration;
  const { offset } = name;
  const receiver = identifier("this", offset);
  const fieldFunction = {
    name: identifier(`#fields-${offset}`, offset), parameters: [], classRole: "fields",
    body: lowerClassFields(fields, classIdentity, offset),
  };
  const initialize = {
    kind: "declaration", target: { ...receiver }, mutable: false, offset,
    value: { kind: "call", callee: { ...fieldFunction.name }, args: [], offset },
  };
  const statements = constructor?.body ?? [];
  rewriteReturns(statements, fail);
  const factory = {
    name, parameters: constructor?.parameters ?? [], classRole: "constructor",
    body: [initialize, ...statements, returning({ ...receiver }, offset)],
  };
  const methodFunctions = new Map(methods.map((method) => {
    const receiver = { pattern: identifier("this", method.name.offset), fallback: null, rest: false, receiver: true };
    return [method.name.name, {
      ...method, name: identifier(`#method-${method.name.offset}`, method.name.offset), classRole: "method",
      parameters: [receiver, ...method.parameters],
    }];
  }));
  return { classIdentity, factory, fieldFunction, methodFunctions };
}

function rewriteReturns(body, fail) {
  for (const statement of body) {
    if (statement.kind === "return") {
      if (!statement.bare) fail(statement, "A class constructor cannot return a value");
      statement.value = identifier("this", statement.offset);
    }
    for (const branch of [statement.body, statement.consequent, statement.alternate, statement.handler, statement.cleanup]) {
      if (Array.isArray(branch)) rewriteReturns(branch, fail);
    }
    for (const branch of statement.cases ?? []) rewriteReturns(branch.body, fail);
  }
}

