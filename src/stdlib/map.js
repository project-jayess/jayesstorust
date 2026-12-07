import { requireType } from "../semantic/check-expression.js";
import { collectionItems, collectionMember, collectionMemberDescription, isCollectionMember } from "../semantic/collection-member.js";
import { arrayType, sequenceType, valueAlternatives } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

const handle = "mapHandle";
const operation = (name, parameterTypes, returnType) =>
  [name, { intrinsic: `map.${name}`, parameterTypes, returnType }];
const pairs = (type) => valueAlternatives(type).every((item) =>
  item?.kind === "array" && item.fields.length === 2 && item.fields.every(([, field]) => isCollectionMember(field)));

function entryOperation(name, result, arity = 2) {
  return [name, typedIntrinsic(`map.${name}`, arity, ([map, key, value], args, fail) => {
    requireType(map, handle, args[0], "Map handles", fail);
    if (!isCollectionMember(key)) fail(args[1], `Map keys require ${collectionMemberDescription}`);
    if (arity === 3 && !isCollectionMember(value)) fail(args[2], `Map values require ${collectionMemberDescription}`);
    return result;
  })];
}

function bulk(name, hasHandle, validate, diagnostic) {
  const index = hasHandle ? 1 : 0;
  return [name, typedIntrinsic(`map.${name}`, index + 1, (types, args, fail) => {
    if (hasHandle) requireType(types[0], handle, args[0], "Map handles", fail);
    if (!collectionItems(types[index])?.every(validate)) fail(args[index], diagnostic);
    return handle;
  })];
}

const pairError = `Map entries require an array of two-item pairs containing ${collectionMemberDescription}`;
export const mapBuiltins = new Map([
  operation("create", [], handle),
  entryOperation("get", collectionMember), entryOperation("set", handle, 3),
  entryOperation("has", "boolean"), entryOperation("deleteKey", "boolean"),
  operation("clear", [handle], handle), operation("size", [handle], "number"),
  operation("keys", [handle], sequenceType(collectionMember)),
  operation("values", [handle], sequenceType(collectionMember)),
  operation("entries", [handle], sequenceType(arrayType([collectionMember, collectionMember]))),
  bulk("fromEntries", false, pairs, pairError), bulk("setAll", true, pairs, pairError),
  bulk("deleteAll", true, isCollectionMember, `Map keys require an array of ${collectionMemberDescription}`),
  operation("isMap", ["any"], "boolean"),
]);
