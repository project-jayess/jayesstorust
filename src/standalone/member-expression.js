import { join, mutable } from "jayess:array";
import { accept, at, expect, fail, peek, take } from "./cursor.js";
import { member, textValue, value } from "./rust-expression.js";
import { classMemberKind } from "./class-layout.js";
import { addShape, expressionShape } from "./shape-plan.js";

export function readSubscript(syntax, read) {
  expect(syntax, "[");
  const key = read();
  expect(syntax, "]");
  return key;
}

export function memberKey(key) {
  return value(textValue(key), "string", false, false, -1, mutable([key]));
}

function privateOwner(state, key) {
  for (const name of state.privateNames) {
    if (name === key) { return state.classOwner; }
  }
  fail(state.syntax, join(["Private member '", key, "' is outside its declaring class"], ""));
  return "";
}

function knownMember(state, receiver, key, optional, owner) {
  const result = member(receiver, key.code, optional, owner);
  if (!optional && !receiver.optionalPath) {
    result.valueKind = classMemberKind(state.layouts, receiver.classId, receiver.valueKind === "class", owner, key.choices);
  }
  const parent = expressionShape(state.shapes, receiver);
  if (parent >= 0) {
    const inputs = mutable([parent, expressionShape(state.shapes, key)]);
    result.shape = addShape(state.shapes, "member", "", "", inputs, key.choices, owner, -1, optional);
  }
  return result;
}

export function readMember(state, receiver, optional, read) {
  const syntax = state.syntax;
  const named = optional ? !at(syntax, "[") : accept(syntax, ".");
  if (!named) {
    const key = readSubscript(syntax, read);
    return knownMember(state, receiver, key, optional, "");
  }
  if (peek(syntax).kind === "private") {
    const key = take(syntax).text;
    return knownMember(state, receiver, memberKey(key), optional, privateOwner(state, key));
  }
  if (peek(syntax).kind !== "word") { fail(syntax, "Expected a property name"); }
  const key = take(syntax).text;
  return knownMember(state, receiver, memberKey(key), optional, "");
}
