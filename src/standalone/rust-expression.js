import { join } from "jayess:array";
import { quote } from "./rust-text.js";
import { cloneLocal } from "./emit-local.js";
import { unknownTextChoices } from "./text-choices.js";

export function value(code, valueKind = "", unaryBase = false, optionalPath = false, fixedCount = -1,
  choices = unknownTextChoices) {
  return { code, slot: "", global: "", writable: false, receiver: "", key: "", owner: "",
    unaryBase, optionalPath, valueKind, fixedCount, choices, callTarget: "", classId: "", shape: -1 };
}

export function binding(symbol) {
  const code = cloneLocal(symbol.target, symbol.mutable);
  return { code, slot: symbol.target, global: "", writable: symbol.mutable, receiver: "", key: "", owner: "",
    unaryBase: false, optionalPath: false, valueKind: symbol.valueKind, fixedCount: symbol.fixedCount, choices: unknownTextChoices,
    callTarget: "", classId: symbol.classId, shape: symbol.shape };
}

export function globalBinding(symbol, choices) {
  const code = join(["runtime::get_global(&", symbol.target, ", ", quote(symbol.name), ")"], "");
  const access = value(code);
  access.global = symbol.target;
  access.writable = symbol.writable;
  access.choices = choices;
  return access;
}

function access(receiver, key, owner) {
  if (owner === "") { return join(["runtime::read(", receiver, ", ", key, ")"], ""); }
  return join(["runtime::read_private(", receiver, ", &", owner, ", ", key, ")"], "");
}

export function member(receiver, key, optional, owner = "") {
  if (optional) {
    const code = join(["{ let receiver = ", receiver.code, "; if matches!(&receiver, V::Null) { V::Null } else { ",
      access("receiver", key, owner), " } }"], "");
    return value(code, "", false, true);
  }
  const code = access(receiver.code, key, owner);
  return { code, slot: "", global: "", writable: !receiver.optionalPath, receiver: receiver.code, key, owner,
    unaryBase: false, optionalPath: receiver.optionalPath, valueKind: "", fixedCount: -1, choices: unknownTextChoices,
    callTarget: "", classId: "", shape: -1 };
}

export function textValue(text) {
  return join(["V::text(", quote(text), ")"], "");
}

export function numberValue(text) {
  return join(["V::Number(", quote(text), ".parse::<f64>().unwrap())"], "");
}

export function binary(op, left, right) {
  if (op === "??") {
    return join(["{ let left = ", left, "; if matches!(left, V::Null) { ", right, " } else { left } }"], "");
  }
  if (op === "&&" || op === "||") {
    const yes = op === "&&" ? right : "left";
    const no = op === "&&" ? "left" : right;
    return join(["{ let left = ", left, "; if runtime::truthy(&left) { ", yes, " } else { ", no, " } }"], "");
  }
  return join(["runtime::binary(", quote(op), ", ", left, ", ", right, ")"], "");
}

export function unary(op, operand) {
  if (op === "!") { return join(["V::Bool(!runtime::truthy(&", operand, "))"], ""); }
  const sign = op === "-" ? "-" : "";
  return join(["V::Number(", sign, "runtime::number(&", operand, "))"], "");
}

export function conditional(test, yes, no) {
  return join(["(if runtime::truthy(&", test, ") { ", yes, " } else { ", no, " })"], "");
}
