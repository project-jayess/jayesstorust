import { emitAggregate, readDynamicIndex, readField, readStoredField } from "./emit-object.js";
import { writeStatic } from "./emit-module-state.js";
import { emitCoalesce } from "./emit-nullable.js";
import { emitAssignment } from "./emit-assignment.js";
import { quotedString } from "./value-types.js";
import { convertValue } from "./emit-union.js";
import { copyRestTail, readRestIndex } from "./emit-rest-array.js";
import { emitRuntimeObjectRest } from "./emit-runtime-object-rest.js";
import { emitMemberKey } from "./emit-member-key.js";

export function newCell(value) {
  return `std::rc::Rc::new(std::cell::RefCell::new(${value}))`;
}

export function emitPattern(pattern, source, { bindingName, emitExpression, assignment }) {
  const bindings = [];
  const values = [];
  const statements = [];
  let nextProjection = 0;
  let nextKey = 0;
  function saveKey(expression, excluded) {
    const key = `_jayess_pattern_key_${nextKey++}`;
    statements.push(`let ${key} = ${emitExpression(expression, false)};`);
    excluded.push(key);
    return key;
  }

  function visit(target, value) {
    if (assignment && (target.kind === "identifier" || target.kind === "member")) {
      const write = emitAssignment(target, "_jayess_projected", { bindingName, emitExpression });
      statements.push(`{ let _jayess_projected = ${value}; ${write} }`);
      return;
    }
    if (target.kind === "identifier") {
      const { binding } = target;
      const name = bindingName(target);
      value = convertValue(value, target.initializerType, binding.type);
      if (binding.staticName) statements.push(writeStatic(binding, value, true));
      else {
        const modifier = binding.reassigned && !binding.cell ? "mut " : "";
        statements.push(`let ${name} = ${binding.cell ? newCell(value) : value};`);
        bindings.push(`${modifier}${name},`);
        values.push(`${name},`);
      }
      return;
    }
    const name = `_jayess_pattern_${nextProjection++}`;
    statements.push(`let ${name} = ${value};`);
    const excluded = [];
    for (const projection of target.entries) {
      const { member, fallback, useFallback } = projection;
      let field = member.restIndex ? readRestIndex(name, `${member.subscript.value}.0_f64`, member) : readField(name, member);
      if (member.restTail) field = copyRestTail(name, member.restFrom);
      if (member.runtimeObjectRest) {
        for (const key of member.restExcludedKeys ?? []) saveKey(key, excluded);
        field = emitRuntimeObjectRest(name, member, excluded);
      }
      if (member.restFields) {
        for (const key of member.restExcludedKeys ?? []) saveKey(key, excluded);
        field = emitAggregate(member.restFields.map((item) =>
          member.restSparse ? restSlot(name, item, excluded) : readField(name, item)));
      }
      if (member.dynamicFields) {
        const key = member.subscript ? saveKey(member.subscript, excluded) : emitMemberKey(member, emitExpression);
        // The record may still be needed by subsequent projections in this pattern.
        field = readDynamicIndex(`${name}.clone()`, `${key}.clone()`, member);
      }
      const result = useFallback
        ? emitCoalesce(field, emitExpression(fallback, false), member.type, fallback.type, projection.resultType)
        : field;
      visit(projection.target, result);
    }
  }

  visit(pattern, source);
  if (!bindings.length) return `{ ${statements.join(" ")} }`;
  return `let (${bindings.join(" ")}) = { ${statements.join(" ")} (${values.join(" ")}) };`;
}

function restSlot(object, member, excluded) {
  const field = readStoredField(object, member);
  const present = member.sparse ? field : `Some(${field})`;
  if (!excluded.length) return present;
  const key = quotedString(member.key);
  const omit = excluded.map((name) => `${name}.as_ref() == ${key}`).join(" || ");
  return `if ${omit} { None } else { ${present} }`;
}
