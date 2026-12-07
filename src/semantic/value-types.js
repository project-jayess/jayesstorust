export function functionType(parameters, result, storageSafe = false) {
  return { kind: "function", parameters, result, ...(storageSafe ? { storageSafe } : {}) };
}

export function isFunctionType(type) {
  return type?.kind === "function";
}

export function recordType(fields, sparse = false) {
  return sparse ? { kind: "record", fields: [...fields], sparse } : { kind: "record", fields: [...fields] };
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

export function isAggregateType(type) {
  return isRecordType(type) || type?.kind === "array";
}

export function isNullableType(type) {
  return type?.kind === "nullable";
}

export function isUnionType(type) {
  return type?.kind === "union";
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
    } else {
      const key = JSON.stringify(type?.storageSafe ? functionType(type.parameters, type.result) : type);
      if (!members.has(key) || !type?.storageSafe) members.set(key, type);
    }
  }
  for (const type of types) add(type);
  const ordered = [...members.keys()].sort().map((key) => members.get(key));
  if (!ordered.length) return "null";
  const type = ordered.length === 1 ? ordered[0] : { kind: "union", members: ordered };
  return hasNull ? nullable(type) : type;
}

export function nullable(type) {
  return type === "null" || isNullableType(type) ? type : { kind: "nullable", inner: type };
}

export function containsFunction(type) {
  if (type?.kind === "sequence") return containsFunction(type.element);
  if (isNullableType(type)) return containsFunction(type.inner);
  if (isUnionType(type)) return type.members.some(containsFunction);
  return isFunctionType(type) || (isAggregateType(type) && type.fields.some(([, field]) => containsFunction(field)));
}

export function sameType(left, right) {
  if (left === right) return true;
  if (left?.kind === "eventEmitter" && right?.kind === "eventEmitter") {
    return left.payload.length === right.payload.length &&
      left.payload.every((type, index) => sameType(type, right.payload[index]));
  }
  if (left?.kind === "threadHandle" && right?.kind === "threadHandle") return sameType(left.result, right.result);
  if (left?.kind === "asyncTask" && right?.kind === "asyncTask") return sameType(left.result, right.result);
  if (left?.kind === "channel" && right?.kind === "channel") return sameType(left.element, right.element);
  if (left?.kind === "vector" && right?.kind === "vector") return sameType(left.element, right.element);
  if (left?.kind === "dictionary" && right?.kind === "dictionary") return sameType(left.element, right.element);
  if (left?.kind === "sequence" && right?.kind === "sequence") return sameType(left.element, right.element);
  if (left?.kind === "iterator" && right?.kind === "iterator") return sameType(left.element, right.element);
  if (isNullableType(left) && isNullableType(right)) return sameType(left.inner, right.inner);
  if (isUnionType(left) && isUnionType(right)) {
    return left.members.length === right.members.length && left.members.every((member, index) => sameType(member, right.members[index]));
  }
  if (isFunctionType(left) && isFunctionType(right)) {
    return left.storageSafe === right.storageSafe && sameCallableSignature(left, right);
  }
  if (!isAggregateType(left) || left.kind !== right?.kind) return false;
  return left.sparse === right.sparse && left.fields.length === right.fields.length && left.fields.every(([name, type], index) => {
    const [otherName, otherType] = right.fields[index];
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
    && sameType(left.result, right.result) && left.parameters.length === right.parameters.length
    && left.parameters.every((type, index) => sameType(type, right.parameters[index]));
}

export function canForgetCallableStorage(actual, expected) {
  return actual?.storageSafe && !expected?.storageSafe && sameCallableSignature(actual, expected);
}

export function typeName(type) {
  if (type?.kind === "eventEmitter") return `event emitter (${type.payload.map(typeName).join(", ")})`;
  if (type?.kind === "iterator") return `iterator of ${typeName(type.element)}`;
  if (type?.kind === "threadHandle") return `thread handle returning ${typeName(type.result)}`;
  if (type?.kind === "asyncTask") return `async task returning ${typeName(type.result)}`;
  if (type?.kind === "channel") return `channel of ${typeName(type.element)}`;
  if (type?.kind === "vector") return `resizable array of ${typeName(type.element)}`;
  if (type?.kind === "dictionary") return `mutable object of ${typeName(type.element)}`;
  if (type?.kind === "sequence") return `sequence of ${typeName(type.element)}`;
  if (isNullableType(type)) return `${typeName(type.inner)} or null`;
  if (isUnionType(type)) return type.members.map(typeName).join(" or ");
  if (isRecordType(type)) return `object with fields {${type.fields.map(([name]) => name).join(", ")}}`;
  if (type?.kind === "array") return `array [${type.fields.map(([, field]) => typeName(field)).join(", ")}]`;
  return isFunctionType(type) ? `function with ${type.parameters.length} parameters returning ${typeName(type.result)}` : type;
}

export function isSharedType(type) {
  if (isNullableType(type)) return isSharedType(type.inner);
  if (isUnionType(type)) return type.members.some(isSharedType);
  return type === "string" || type === "markup" || ["sequence", "vector", "dictionary"].includes(type?.kind) || isNativeHandleType(type) || isFunctionType(type) || isAggregateType(type);
}

const nativeHandles = new Set([
  "timerToken",
  "bytes", "processHandle", "subprocessStream", "fileReadStream", "fileWriteStream",
  "cancellationToken", "timerToken", "rasterSurface", "nativeWindow", "skiaScene", "skiaAnimation", "jsonValue", "regexHandle", "dateHandle",
  "hashHandle",
  "fontHandle",
  "validationSchema",
  "watchHandle",
  "kvHandle",
  "setHandle",
  "mapHandle",
  "tcpSocket", "tcpListener", "tcpCallbackListener",
  "httpServer", "httpReply",
]);

export function isNativeHandleType(type) {
  return nativeHandles.has(type) || type?.kind === "eventEmitter"
    || type?.kind === "threadHandle" || type?.kind === "asyncTask" || type?.kind === "channel" || type?.kind === "iterator";
}
