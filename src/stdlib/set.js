import { requireType } from "../semantic/check-expression.js";
import { collectionItems, isCollectionMember, collectionMember, collectionMemberDescription } from "../semantic/collection-member.js";
import { arrayType, sequenceType } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

const handle = "setHandle";
const operation = (name, parameterTypes, returnType) =>
  [name, { intrinsic: `set.${name}`, parameterTypes, returnType }];
const membership = (name, result) => [name, typedIntrinsic(`set.${name}`, 2, ([set, value], args, fail) => {
  requireType(set, handle, args[0], "Set handles", fail);
  if (!isCollectionMember(value)) fail(args[1], `Set members require ${collectionMemberDescription}`);
  return result;
})];

export const setBuiltins = new Map([
  operation("create", [], handle),
  membership("add", handle), membership("has", "boolean"), membership("deleteValue", "boolean"),
  operation("clear", [handle], handle), operation("size", [handle], "number"),
  operation("values", [handle], sequenceType(collectionMember)),
  operation("entries", [handle], sequenceType(arrayType([collectionMember, collectionMember]))),
  ["fromValues", typedIntrinsic("set.fromValues", 1, ([type], [arg], fail) => {
    if (!collectionItems(type)?.every(isCollectionMember)) {
      fail(arg, `Set construction requires an array of ${collectionMemberDescription}`);
    }
    return handle;
  })],
  ...["union", "intersection", "difference"].map((name) => operation(name, [handle, handle], handle)),
  operation("isSet", ["any"], "boolean"),
]);
