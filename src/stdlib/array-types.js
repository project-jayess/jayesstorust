import { collectionItemAlternatives } from "../semantic/collection-member.js";
import { canAssign, functionType, isFunctionType, joinTypes } from "../semantic/value-types.js";

export function arrayItems(type, source, operation, fail) {
  const items = collectionItemAlternatives(type);
  if (!items) fail(source, `${operation} requires an array or immutable sequence`);
  return items;
}

export function arrayElement(type, source, operation, fail) {
  return joinTypes(arrayItems(type, source, operation, fail));
}

export function checkArrayCallback(check, callback, parameters) {
  return check(callback, { ...functionType(parameters, "null"), allowParameterPrefix: true });
}

export function acceptsArrayCallback(callback, parameters) {
  return isFunctionType(callback) && callback.parameters.length <= parameters.length &&
    callback.parameters.every((type, index) => canAssign(parameters[index], type));
}
