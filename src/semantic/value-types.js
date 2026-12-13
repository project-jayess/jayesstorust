import { storedFields } from "../ast/aggregate-fields.js";

export function functionType(parameters, result, storageSafe = false, throws, variadic) {
  return { kind: "function", parameters, result, ...(storageSafe ? { storageSafe } : {}),
    ...(throws === undefined ? {} : { throws }), ...(variadic ? { variadic } : {}) };
}

export function isFunctionType(type) {
  return type?.kind === "function";
}

export function recordType(fields, sparse = false, classIdentity, privateFields) {
  const record = { kind: "record", fields: [...fields], ...(sparse ? { sparse } : {}), ...(classIdentity ? { classIdentity } : {}) };
  if (privateFields) record.privateFields = [...privateFields];
  return record;
}

export function isRecordType(type) {
  return type?.kind === "record";
}

export function arrayType(elements) {
  return { kind: "array", fields: elements.map((type, index) => [index, type]) };
}

export function sequenceType(element) {
  return { kind: "sequence", element };
}

export function iteratorType(element, storageSafe = false) {
  return { kind: "iterator", element, ...(storageSafe ? { storageSafe } : {}) };
}

export function asyncIteratorType(element, result, rejection) {
  return { kind: "asyncIterator", element, result, ...(rejection === undefined ? {} : { rejection }) };
}

export function taskType(result, rejection, storageSafe = false) {
  return {
    kind: "asyncTask", result, ...(rejection === undefined ? {} : { rejection }),
    ...(storageSafe ? { storageSafe: true } : {}),
  };
}

export function isAggregateType(type) {
  return isRecordType(type) || type?.kind === "array";
}

export function isNullableType(type) {
  return type?.kind === "nullable";
}

export function isUnionType(type) {
  return type?.kind === "union";
}

export function storageDepth(type) {
  return type?.storageDepth ?? (type?.storageSafe ? 0 : undefined);
}

export function shapeWithoutStorageSafety(type) {
  if (storageDepth(type) === undefined) return type;
  const { storageSafe, storageDepth: depth, ...shape } = type;
  return shape;
}

export function joinTypes(types) {
  const members = new Map();
  let hasNull = false;
  function add(type) {
    if (type === "null") hasNull = true;
    else if (isNullableType(type)) {
      hasNull = true;
      add(type.inner);
    } else if (isUnionType(type)) {
      for (const member of type.members) add(member);
    } else if (type?.kind === "asyncTask" || type?.kind === "asyncIterator") {
      const iterator = type.kind === "asyncIterator";
      const resultShape = iterator ? asyncIteratorType(type.element, type.result) : { kind: type.kind, result: type.result };
      const key = JSON.stringify(resultShape);
      const previous = members.get(key);
      if (!previous) members.set(key, type);
      else {
        const rejection = previous.rejection === undefined ? type.rejection
          : type.rejection === undefined ? previous.rejection : joinTypes([previous.rejection, type.rejection]);
        members.set(key, iterator ? asyncIteratorType(type.element, type.result, rejection)
          : taskType(type.result, rejection, previous.storageSafe && type.storageSafe));
      }
    } else {
      const key = JSON.stringify(joinShape(type));
      const depth = storageDepth(type);
      const previous = members.get(key);
      const previousDepth = storageDepth(previous);
      const selected = !previous || depth === undefined || (previousDepth !== undefined && depth > previousDepth)
        ? type : previous;
      const forgetResult = isFunctionType(type) && sameTaskSignature(previous?.result, type.result) &&
        previous.result.storageSafe !== type.result.storageSafe;
      members.set(key, forgetResult ? { ...selected, result: shapeWithoutStorageSafety(selected.result) } : selected);
    }
  }
  for (const type of types) add(type);
  const ordered = [...members.keys()].sort().map((key) => members.get(key));
  if (!ordered.length) return "null";
  const type = ordered.length === 1 ? ordered[0] : { kind: "union", members: ordered };
  return hasNull ? nullable(type) : type;
}

function joinShape(type) {
  const shape = shapeWithoutStorageSafety(type);
  // A task's storage proof does not change the callable's Rust signature.
  return isFunctionType(type) && type.result?.kind === "asyncTask"
    ? { ...shape, result: shapeWithoutStorageSafety(type.result) } : shape;
}

export function nullable(type) {
  return type === "null" || isNullableType(type) ? type : { kind: "nullable", inner: type };
}

function containsStoredType(type, matches) {
  if (type?.kind === "sequence") return containsStoredType(type.element, matches);
  if (isNullableType(type)) return containsStoredType(type.inner, matches);
  if (isUnionType(type)) return type.members.some((member) => containsStoredType(member, matches));
  return matches(type) || (isAggregateType(type) && storedFields(type).some(([, field]) => containsStoredType(field, matches)));
}

const isAsyncIterator = (type) => type?.kind === "asyncIterator";
export const containsAsyncIterator = (type) => containsStoredType(type, isAsyncIterator);
export const containsClosure = (type) => containsStoredType(type, (member) => isFunctionType(member) || isAsyncIterator(member));

export function sameType(left, right) {
  if (left === right) return true;
  if (left?.kind === "eventEmitter" && right?.kind === "eventEmitter") {
    return left.payload.length === right.payload.length &&
      left.payload.every((type, index) => sameType(type, right.payload[index]));
  }
  if (left?.kind === "threadHandle" && right?.kind === "threadHandle") {
    return sameType(left.result, right.result) && sameType(left.throws, right.throws);
  }
  if (left?.kind === "asyncTask" && right?.kind === "asyncTask") {
    return left.storageSafe === right.storageSafe && sameTaskSignature(left, right);
  }
  if (sameAsyncIteratorLayout(left, right)) return sameType(left.rejection, right.rejection);
  if (left?.kind === "channel" && right?.kind === "channel") return sameType(left.element, right.element);
  if (left?.kind === "vector" && right?.kind === "vector") {
    return left.restMinimum === right.restMinimum && sameType(left.element, right.element);
  }
  if (left?.kind === "dictionary" && right?.kind === "dictionary") return sameType(left.element, right.element);
  if (left?.kind === "sequence" && right?.kind === "sequence") return sameType(left.element, right.element);
  if (left?.kind === "iterator" || right?.kind === "iterator") {
    return sameIteratorElement(left, right) && left.storageSafe === right.storageSafe;
  }
  if (isNullableType(left) && isNullableType(right)) return sameType(left.inner, right.inner);
  if (isUnionType(left) && isUnionType(right)) {
    return left.members.length === right.members.length && left.members.every((member, index) => sameType(member, right.members[index]));
  }
  if (isFunctionType(left) && isFunctionType(right)) {
    return storageDepth(left) === storageDepth(right) && sameCallableSignature(left, right);
  }
  if (!isAggregateType(left) || left.kind !== right?.kind) return false;
  if (left.classIdentity?.id !== right.classIdentity?.id) return false;
  if (left.sparse !== right.sparse || left.classSlots !== right.classSlots || left.fields.length !== right.fields.length) return false;
  const optional = left.optionalClassFields ?? [];
  const otherOptional = right.optionalClassFields ?? [];
  if (optional.length !== otherOptional.length || optional.some((name, index) => name !== otherOptional[index])) return false;
  const fields = storedFields(left);
  const otherFields = storedFields(right);
  return fields.length === otherFields.length && fields.every(([name, type], index) => {
    const [otherName, otherType] = otherFields[index];
    return name === otherName && sameType(type, otherType);
  });
}

export function valueAlternatives(type) {
  if (isNullableType(type)) return ["null", ...valueAlternatives(type.inner)];
  return isUnionType(type) ? type.members : [type];
}

const scalarKinds = new Set(["null", "number", "boolean", "string"]);

export function isScalarStorage(type) {
  return type !== undefined && valueAlternatives(type).every((member) => scalarKinds.has(member));
}

export function canAssign(actual, expected) {
  return sameType(joinTypes([actual, expected]), expected);
}

export function sameCallableSignature(left, right) {
  return isFunctionType(left) && isFunctionType(right)
    && left.variadic?.minimum === right.variadic?.minimum
    && sameType(left.result, right.result) && sameType(left.throws, right.throws) && left.parameters.length === right.parameters.length
    && left.parameters.every((type, index) => sameType(type, right.parameters[index]));
}

export function sameIteratorElement(left, right) {
  return left?.kind === "iterator" && right?.kind === "iterator" && sameType(left.element, right.element);
}

export function sameAsyncIteratorLayout(left, right) {
  return left?.kind === "asyncIterator" && right?.kind === "asyncIterator" &&
    sameType(left.element, right.element) && sameType(left.result, right.result);
}

export function canWidenAsyncIteratorRejection(actual, expected) {
  return sameAsyncIteratorLayout(actual, expected) &&
    (actual.rejection === undefined || (expected.rejection !== undefined && canAssign(actual.rejection, expected.rejection)));
}

export function sameTaskSignature(left, right) {
  return left?.kind === "asyncTask" && right?.kind === "asyncTask" &&
    sameType(left.result, right.result) && sameType(left.rejection, right.rejection);
}

export function sameCallableTaskLayout(left, right) {
  return isFunctionType(left) && isFunctionType(right) && sameTaskSignature(left.result, right.result) &&
    sameCallableSignature({ ...left, result: right.result }, right);
}

export function canForgetStorageSafety(actual, expected) {
  if (sameCallableTaskLayout(actual, expected) && actual.result.storageSafe && !expected.result.storageSafe) {
    const depth = storageDepth(actual);
    const maximum = storageDepth(expected);
    return maximum === undefined || (depth !== undefined && depth <= maximum);
  }
  return storageDepth(actual) !== undefined && storageDepth(expected) === undefined &&
    (sameCallableSignature(actual, expected) || sameIteratorElement(actual, expected) || sameTaskSignature(actual, expected));
}

export function canWidenStorageDepth(actual, expected) {
  const depth = storageDepth(actual);
  const maximum = storageDepth(expected);
  return depth !== undefined && maximum !== undefined && depth <= maximum &&
    sameCallableSignature(actual, expected);
}

export function canWidenTaskRejection(actual, expected) {
  return actual?.kind === "asyncTask" && expected?.kind === "asyncTask" &&
    (!expected.storageSafe || actual.storageSafe === true) &&
    sameType(actual.result, expected.result) &&
    (actual.rejection === undefined ||
      (expected.rejection !== undefined && canAssign(actual.rejection, expected.rejection)));
}

export function typeName(type) {
  if (type?.kind === "eventEmitter") return `event emitter (${type.payload.map(typeName).join(", ")})`;
  if (type?.kind === "iterator") {
    return `iterator of ${typeName(type.element)}${type.storageSafe ? " with cycle-safe storage" : ""}`;
  }
  if (type?.kind === "asyncIterator") return `async iterator of ${typeName(type.element)} returning ${typeName(type.result)}`;
  if (type?.kind === "threadHandle") return `thread handle returning ${typeName(type.result)}`;
  if (type?.kind === "asyncTask") {
    const rejection = type.rejection === undefined ? "" : ` and rejecting with ${typeName(type.rejection)} or string`;
    return `async task returning ${typeName(type.result)}${rejection}${type.storageSafe ? " with cycle-safe storage" : ""}`;
  }
  if (type?.kind === "channel") return `channel of ${typeName(type.element)}`;
  if (type?.kind === "vector") return type.restMinimum === undefined
    ? `resizable array of ${typeName(type.element)}` : `rest array of ${typeName(type.element)}`;
  if (type?.kind === "dictionary") return `mutable object of ${typeName(type.element)}`;
  if (type?.kind === "sequence") return `sequence of ${typeName(type.element)}`;
  if (isNullableType(type)) return `${typeName(type.inner)} or null`;
  if (isUnionType(type)) return type.members.map(typeName).join(" or ");
  if (isRecordType(type)) return type.classIdentity ? `instance of '${type.classIdentity.name}'`
    : `object with fields {${type.fields.map(([name]) => name).join(", ")}}`;
  if (type?.kind === "array") return `array [${type.fields.map(([, field]) => typeName(field)).join(", ")}]`;
  if (isFunctionType(type)) {
    if (type.variadic) return `variadic function returning ${typeName(type.result)}`;
    const captures = type.storageDepth === undefined ? "" : ` with live capture depth ${type.storageDepth}`;
    return `function with ${type.parameters.length} parameters returning ${typeName(type.result)}${captures}`;
  }
  return type;
}

export function isSharedType(type) {
  if (isNullableType(type)) return isSharedType(type.inner);
  if (isUnionType(type)) return type.members.some(isSharedType);
  return type === "string" || type === "markup" || type === "generatorResumePayload" ||
    ["sequence", "vector", "dictionary"].includes(type?.kind) || isNativeHandleType(type) || isFunctionType(type) || isAggregateType(type);
}

const nativeHandles = new Set([
  "timerToken",
  "bytes", "processHandle", "subprocessStream", "fileReadStream", "fileWriteStream",
  "cancellationToken", "timerToken", "rasterSurface", "nativeWindow", "skiaScene", "skiaAnimation", "interactiveMarkup", "jsonValue", "regexHandle", "dateHandle",
  "hashHandle",
  "fontHandle",
  "nativeWebView", "webAsset", "nativeMedia",
  "gpuDevice", "gpuSurface", "gpuBuffer", "gpuTexture", "gpuShader", "gpuPipeline", "gpuFrame",
  "validationSchema",
  "watchHandle",
  "kvHandle",
  "setHandle",
  "mapHandle",
  "tcpSocket", "tcpListener", "tcpCallbackListener",
  "httpServer", "httpReply",
]);

export function isNativeHandleType(type) {
  return nativeHandles.has(type) || type?.kind === "eventEmitter" || type?.kind === "threadHandle" ||
    ["asyncTask", "channel", "iterator", "asyncIterator"].includes(type?.kind);
}
