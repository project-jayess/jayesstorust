import { lowerClassFields } from "./lower-class-fields.js";
import { planConstructor } from "./class-constructor-stages.js";
import { inheritedFieldsParameter, lowerFieldInitializer, withInheritedFieldReads } from "./lower-inherited-fields.js";
import { lowerInitializerCalls } from "./class-initializer-calls.js";

const identifier = (name, offset) => ({ kind: "identifier", name, offset });
const returning = (value, offset) => ({ kind: "return", value, offset });

export function lowerClass(declaration, fail) {
  const { name, fields, constructor, methods, classIdentity, base } = declaration;
  const { offset } = name;
  const receiver = identifier("this", offset);
  const inherited = inheritedFieldsParameter(offset);
  const computedFields = fields.some(({ key }) => key.keyBinding);
  const initializers = lowerInitializerCalls(fields, inherited.pattern, classIdentity.id, computedFields);
  const usesInitializerReceiver = computedFields || initializers.calls.size > 0;
  const allocateInstance = Boolean(base || usesInitializerReceiver);
  const fieldShapes = base ? withInheritedFieldReads(initializers.fields, inherited.pattern) : initializers.fields;
  const fieldFunction = {
    name: identifier(`#fields-${offset}`, offset), parameters: allocateInstance ? [inherited] : [], classRole: "fields",
    analysisOnly: allocateInstance,
    body: lowerClassFields(fieldShapes, classIdentity, offset),
  };
  const fieldInitializer = lowerFieldInitializer(declaration, receiver, initializers.calls);
  const statements = constructor?.body ?? [];
  rewriteReturns(statements, fail);
  const { parameters, stages } = planConstructor(declaration, receiver, fieldInitializer, fail);
  const initializeInstance = {
    name: identifier(`#initialize-${offset}`, offset), classRole: "initializeInstance",
    parameters: [{ pattern: { ...receiver }, fallback: null, rest: false, receiver: true }, ...parameters],
    body: [...stages, returning({ ...receiver }, offset)],
  };
  const initialize = {
    kind: "declaration", target: { ...receiver }, mutable: false, offset,
    value: allocateInstance ? { kind: "classInstance", classId: classIdentity.id, offset }
      : { kind: "call", callee: { ...fieldFunction.name }, args: [], offset },
  };
  const factory = {
    name, parameters, classRole: "constructor", classIdentity, fieldFunction, initializeInstance,
    fieldNames: fields.map(({ key }) => key), methodNames: methods.map((method) => method.name), usesInitializerReceiver,
    body: [initialize, ...(allocateInstance ? stages : statements), returning({ ...receiver }, offset)],
  };
  const methodFunctions = methods.map((method) => {
    const receiver = { pattern: identifier("this", method.name.offset), fallback: null, rest: false, receiver: true };
    return [method.name, {
      ...method, name: identifier(`#method-${method.name.offset}`, method.name.offset), classRole: "method",
      parameters: [receiver, ...method.parameters],
    }];
  });
  return { classIdentity, factory, fieldFunction, fieldInitializer, initializeInstance, methodFunctions };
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

