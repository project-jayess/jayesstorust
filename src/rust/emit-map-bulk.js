import { isUnionType } from "../semantic/value-types.js";
import { collectionMember } from "../semantic/collection-member.js";
import { iterationPlan } from "../semantic/check-iteration.js";
import { readField } from "./emit-object.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { emitValueIterator } from "./emit-value-iterator.js";

export const mapInsert = `
  if let Some(existing) = entries.iter_mut().find(|(item, _)| same_member(item, &key)) { existing.1 = value; }
  else { entries.push((key, value)); }
`;

export function emitMapBulk(source, type, remove) {
  const plan = iterationPlan("of", type);
  if (plan.iteration.types?.length === 0) return `let _ = ${source};`;
  const pair = (code, type) => `(${type.fields.map(([, field], index) =>
    convertValue(readField(code, { index, type: field }), field, collectionMember)).join(", ")})`;
  const entry = () => isUnionType(plan.element) ? matchUnion("item", plan.element, "pair", pair)
    : pair("item", plan.element);
  return `
    let source = ${source};
    let mut entries = map.borrow_mut();
    for item in ${emitValueIterator("source", plan.iteration, plan.element)} {
      ${remove ? `let key = ${convertValue("item", plan.element, collectionMember)};
        entries.retain(|(item, _)| !same_member(item, &key));`
        : `let (key, value) = ${entry()}; ${mapInsert}`}
    }
  `;
}
