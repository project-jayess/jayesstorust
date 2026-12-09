import { isAggregateType, isFunctionType, isNativeHandleType, isNullableType, isUnionType, sameAsyncIteratorLayout, sameCallableSignature, sameCallableTaskLayout, sameIteratorElement, sameTaskSignature, sameType } from "../semantic/value-types.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { collectionMember } from "../semantic/collection-member.js";

export function emitCoalesce(left, right, leftType, rightType, resultType) {
  if (leftType === "null") return `{ let _ = ${left}; ${right} }`;
  if (!isNullableType(leftType)) return left;
  const present = convertValue("_jayess_present", leftType.inner, resultType);
  const missing = convertValue(right, rightType, resultType);
  return `(match ${left} { Some(_jayess_present) => ${present}, None => ${missing} })`;
}

export function emitEquality(left, right, leftType, rightType) {
  if (leftType === collectionMember && rightType === collectionMember) {
    return `crate::jayess_same_member(&(${left}), &(${right}))`;
  }
  if (isNullableType(leftType) || isNullableType(rightType)) {
    const asOption = (code, type) => isNullableType(type) ? code
      : type === "null" ? `{ let _ = ${code}; None::<()> }` : `Some(${code})`;
    const present = emitEquality("_left", "_right", leftType.inner ?? leftType, rightType.inner ?? rightType);
    return `(match (${asOption(left, leftType)}, ${asOption(right, rightType)}) {
        (Some(_left), Some(_right)) => ${present},
        (None, None) => true,
        _ => false,
    })`;
  }
  if (isUnionType(leftType)) {
    const compare = matchUnion("_jayess_left", leftType, "_jayess_left_member",
      (member, type) => emitEquality(member, "_jayess_right", type, rightType));
    return `{ let _jayess_left = ${left}; let _jayess_right = ${right}; ${compare} }`;
  }
  if (isUnionType(rightType)) {
    return `{ let _jayess_value = ${left}; ${matchUnion(right, rightType, "_jayess_right_member",
      (member, type) => emitEquality("_jayess_value", member, leftType, type))} }`;
  }
  if (!sameType(leftType, rightType) && !sameCallableSignature(leftType, rightType) &&
      !sameIteratorElement(leftType, rightType) && !sameTaskSignature(leftType, rightType) &&
      !sameCallableTaskLayout(leftType, rightType) && !sameAsyncIteratorLayout(leftType, rightType)) {
    return `{ let _ = ${left}; let _ = ${right}; false }`;
  }
  if (leftType?.kind === "channel") return `std::sync::Arc::ptr_eq(&${left}, &${right})`;
  if (leftType === "cancellationToken") return `std::sync::Arc::ptr_eq(&${left}, &${right})`;
  if (["sequence", "vector", "dictionary"].includes(leftType?.kind) || isAggregateType(leftType) || isFunctionType(leftType) || isNativeHandleType(leftType)) {
    return `std::rc::Rc::ptr_eq(&${left}, &${right})`;
  }
  return `(${left} == ${right})`;
}
