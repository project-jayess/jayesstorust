import { join } from "jayess:array";
import { quote } from "./rust-text.js";

export function value(code, unaryBase = false) {
  return { code, slot: "", writable: false, receiver: "", key: "", unaryBase };
}

export function binding(symbol) {
  const code = join([symbol.target, ".clone()"], "");
  return { code, slot: symbol.target, writable: symbol.mutable, receiver: "", key: "", unaryBase: false };
}

export function member(receiver, key) {
  const code = join(["runtime::read(", receiver, ", ", key, ")"], "");
  return { code, slot: "", writable: true, receiver, key, unaryBase: false };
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
