import { mutable, push } from "jayess:array";
import { classMemberSlot } from "./class-layout.js";
import { addShape, shapeIds, unionShape } from "./shape-plan.js";
import { rustClassMethod } from "./rust-text.js";

function classSlotShape(plan, receiver, classSide, entry, writing) {
  if (!entry.certain) { return -1; }
  if (entry.kind === "field" && entry.valueKind !== "") { return addShape(plan, "value", entry.valueKind); }
  if (entry.kind !== "method") { return -1; }
  if (writing) { return addShape(plan, "value", "function"); }
  // An inherited static method uses its declaring class as the bound receiver.
  const bound = classSide ? addShape(plan, "value", "class", entry.declaring) : receiver;
  return addShape(plan, "callable", "function", rustClassMethod(entry.declaring, entry.offset), mutable([bound]));
}

export function projectClassMember(plan, layouts, receiver, node, projection, keys) {
  if (node.target === "" || (node.kind !== "record" && node.kind !== "class")) { return -1; }
  const classSide = node.kind === "class";
  const superclass = projection.tag === "super-member";
  const target = superclass ? projection.owner : node.target;
  const privateOwner = superclass ? "" : projection.owner;
  const results = shapeIds();
  for (const key of keys) {
    const entry = classMemberSlot(layouts, target, classSide, privateOwner, key);
    push(results, classSlotShape(plan, receiver, classSide, entry, projection.tag === "field-write"));
  }
  return unionShape(plan, results);
}
