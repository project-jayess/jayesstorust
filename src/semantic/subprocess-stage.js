import { isRecordType } from "./value-types.js";

export function isSubprocessArgumentList(type) {
  if (type?.kind === "array") return type.fields.every(([, field]) => field === "string");
  return ["sequence", "vector"].includes(type?.kind) && type.element === "string";
}

export function subprocessStage(type) {
  if (!isRecordType(type) || type.sparse || type.fields.length !== 2) return undefined;
  const executable = type.fields.findIndex(([name]) => name === "executable");
  const args = type.fields.findIndex(([name]) => name === "args");
  const argumentsType = type.fields[args]?.[1];
  if (type.fields[executable]?.[1] !== "string" || !isSubprocessArgumentList(argumentsType)) return undefined;
  return { executable, args, argumentsType };
}
