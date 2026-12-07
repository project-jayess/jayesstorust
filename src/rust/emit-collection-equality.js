import { inject } from "./emit-union.js";
import { emitEquality } from "./emit-nullable.js";
import { rustType } from "./value-types.js";
import { collectionMember } from "../semantic/collection-member.js";

export function collectionSupport() {
  const type = collectionMember;
  const members = type.inner.members;
  const patterns = members.map((member, index) => {
    const bind = (name) => `Some(${inject(index, members.length, name)})`;
    const equal = emitEquality("left", "right", member, member);
    return `(${bind("left")}, ${bind("right")}) => ${equal},`;
  });
  return `type JayessCollectionMember = Option<${rustType(type.inner)}>;
  fn jayess_same_member(left: &JayessCollectionMember, right: &JayessCollectionMember) -> bool {
    match (left, right) {
      ${patterns.join("\n")}
      (None, None) => true,
      _ => false,
    }
  }`;
}
