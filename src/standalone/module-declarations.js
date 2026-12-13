import { mutable, push, pop } from "jayess:array";
import { accept, at, expect, name } from "./cursor.js";
import { parameterList, readParameters } from "./parameter-list.js";
import { readBlockStart, skipExpression } from "./token-span.js";

export function functionList() {
  const result = mutable([{ identifier: "", args: parameterList(), body: 0, offset: 0, asynchronous: false, generating: false }]);
  pop(result);
  return result;
}

export function globalList() {
  const result = mutable([{ identifier: "", writable: false, initializer: 0, offset: 0 }]);
  pop(result);
  return result;
}

export function readFunction(state, defaultExport, asynchronous) {
  const offset = state.index;
  const generating = accept(state, "*");
  const identifier = defaultExport && at(state, "(") ? "@default" : name(state);
  const args = readParameters(state);
  const body = readBlockStart(state);
  return { identifier, args, body, offset, asynchronous, generating };
}

export function readGlobal(state, writable) {
  const offset = state.index;
  const identifier = name(state);
  expect(state, "=");
  const initializer = state.index;
  skipExpression(state, ";", ";");
  expect(state, ";");
  return { identifier, writable, initializer, offset };
}
