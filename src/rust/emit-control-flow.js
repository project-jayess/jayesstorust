import { breakLabel, continueLabel } from "../ast/control-labels.js";
import { isSharedType } from "../semantic/value-types.js";
import { emitEquality } from "./emit-nullable.js";

export function emitLoop(statement, indent, { emitBlock, emitStatements, emitCondition }) {
  const stop = breakLabel(statement);
  const condition = emitCondition(statement.condition);
  if (statement.kind === "while") return `${stop}: while ${condition} {${emitBlock(statement.body, indent)}`;

  const inner = indent + "    ";
  const head = statement.kind === "for" ? `${inner}if !(${condition}) { break ${stop}; }\n` : "";
  const body = `${inner}${continueLabel(statement)}: {${emitBlock(statement.body, inner)}`;
  let tail = "";
  if (statement.kind === "for") tail = emitStatements(statement.update, inner);
  else if (!statement.endsBlock) tail = `${inner}if !(${condition}) { break ${stop}; }\n`;
  return `${stop}: loop {\n${head}${body}\n${tail}${indent}}`;
}

export function emitSwitch(statement, indent, { emitBlock, emitExpression }) {
  const inner = indent + "    ";
  const name = "_jayess_switch_value";
  const arms = [];
  let fallback = null;
  for (const { label, body } of statement.cases) {
    if (!label) {
      fallback = body;
      continue;
    }
    // Equality may consume a shared value, so each test uses its own reference.
    const type = statement.discriminant.type;
    const value = isSharedType(type) ? `${name}.clone()` : name;
    const equal = emitEquality(value, emitExpression(label), type, label.type);
    arms.push(`if ${equal} {${emitBlock(body, inner)}`);
  }
  if (fallback) arms.push(`{${emitBlock(fallback, inner)}`);
  const branch = arms.length ? `${inner}${arms.join(" else ")}\n` : "";
  return `${breakLabel(statement)}: {\n${inner}let ${name} = ${emitExpression(statement.discriminant, false)};\n${branch}${indent}}`;
}
