import { requireType } from "./check-expression.js";
import { canAssign, isNullableType, isRecordType, isUnionType, sameType, typeName, valueAlternatives } from "./value-types.js";
import { nativeContainerArgument } from "./native-container-argument.js";

function isScalar(type) {
  if (isNullableType(type)) return isScalar(type.inner);
  if (isUnionType(type)) return type.members.every(isScalar);
  return ["null", "number", "boolean", "string", "markup"].includes(type);
}

export function checkNativeArguments(expression, name, argumentTypes, parameters, fail, rustConversions = false) {
  function project(actual, expected, arg, subject) {
    if (actual === "markup" && expected === "string") return null;
    if (expected.projectedItems) {
      if (actual === "null" && expected.allowNull) return { kind: "items", fields: [] };
      if (isUnionType(actual)) {
        return { kind: "variants", members: actual.members.map((member) => project(member, expected, arg, subject)) };
      }
      const item = (type) => isUnionType(type)
        ? { kind: "variants", members: type.members.map(item) }
        : project(type, expected.projectedItems, arg, subject);
      if (actual?.kind === "array") {
        return { kind: "items", fields: actual.fields.map(([, type]) => item(type)) };
      }
      if (actual?.kind === "sequence" || actual?.kind === "vector") {
        return { kind: "items", element: item(actual.element) };
      }
      fail(arg, `'${name}' requires an array or sequence argument`);
    }
    if (expected.recordEntries) {
      if (!isRecordType(actual) || actual.sparse) fail(arg, `'${name}' requires a fixed object argument`);
      const constraint = expected.recordEntries;
      return { kind: "entries", fields: actual.fields.map(([key, type], position) => {
        const subject = `Field '${key}' in '${name}'`;
        if (constraint.variants) {
          const projection = projectEntryVariant(type, constraint.variants, () => {
            fail(arg, `${subject} requires ${[...constraint.variants.keys()].join(" or ")} values`);
          });
          return { key, position, projection };
        }
        return { key, position, projection: project(type, constraint, arg, subject) };
      }) };
    }
    if (expected.projectedFields) {
      if (expected.recordView && sameType(actual, expected.recordView)) return null;
      const fallback = (field) => ({
        fallback: field.default,
        projection: project(field.default.kind, field.type, arg, subject),
      });
      if (actual === "null" && expected.allowNull && expected.projectedFields.every(({ default: fallback }) => fallback !== undefined)) {
        return { kind: "defaults", fields: expected.projectedFields.map(fallback) };
      }
      if (!isRecordType(actual) || actual.sparse) fail(arg, `'${name}' requires a fixed object argument`);
      return { kind: expected.recordView ? "record" : "tuple", fields: expected.projectedFields.map((field) => {
        const position = actual.fields.findIndex(([key]) => key === field.name);
        if (position === -1 && field.default !== undefined) return fallback(field);
        if (position === -1) {
          fail(arg, `'${name}' requires a ${field.type} '${field.name}' field`);
        }
        const type = actual.fields[position][1];
        if (typeof field.type === "string" && !sameType(type, field.type)) {
          fail(arg, `'${name}' requires a ${field.type} '${field.name}' field`);
        }
        return { position, projection: project(type, field.type, arg, `Field '${field.name}' in '${name}'`) };
      }) };
    }
    if (rustConversions && (nativeContainerArgument(actual, expected) ||
        (isNullableType(expected) && canAssign(actual, expected)))) return null;
    if (!rustConversions && isNullableType(expected) && canAssign(actual, expected)) {
      return { kind: "convert", target: expected };
    }
    if (expected !== "any" && (expected !== "scalar" || !isScalar(actual))) {
      requireType(actual, expected, arg, subject, fail);
    }
    return null;
  }
  expression.argumentProjections = parameters.map((expected, index) =>
    project(argumentTypes[index], expected, expression.args[index], `Arguments to '${name}'`));
}

function projectEntryVariant(type, variants, invalid) {
  if (isUnionType(type)) {
    return { kind: "variants", members: type.members.map((member) => projectEntryVariant(member, variants, invalid)) };
  }
  const wrapper = variants.get(type);
  if (!wrapper) invalid();
  return { kind: "wrappedEntry", wrapper };
}
