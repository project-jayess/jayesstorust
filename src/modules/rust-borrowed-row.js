import { rustFixedArrayFields } from "./rust-fixed-array.js";
import { rustNativeText } from "./rust-native-text-type.js";
import { rustOptionInner } from "./rust-option-type.js";
import { rustSequenceLayout } from "./rust-sequence-type.js";
import { rustTupleFields } from "./rust-tuple-types.js";
import { rustPinnedValue } from "./rust-pinned-value.js";
import { rustSharedPointer } from "./rust-shared-pointer.js";
import { rustSizedBoxInner } from "./rust-sized-box.js";

const textViews = { path: "as_path", osString: "as_os_str", cString: "as_c_str" };

function borrowedLeaf(type, acceptsOwned) {
  if (!type.startsWith("&") || type.startsWith("&'") || type.startsWith("&mut ")) return undefined;
  const input = type.slice(1);
  if (input === "str") return { storage: "String", view: "as_str" };
  const text = rustNativeText(type);
  if (text) return { storage: text.buffer, view: text.ownership === "borrowedSlice" ? textViews[text.family] : undefined };
  if (acceptsOwned(input)) return { storage: input };
  const slice = input.startsWith("[") && rustSequenceLayout(type);
  if (slice) {
    const storage = `Vec<${slice.item}>`;
    if (acceptsOwned(storage)) return { storage, view: "as_slice" };
  }
}

function rowStorage(type, acceptsOwned) {
  if (acceptsOwned(type)) return { kind: "owned", storage: type };
  const leaf = borrowedLeaf(type, acceptsOwned);
  if (leaf) return { kind: "borrowed", ...leaf };
  if (type.startsWith("&")) return undefined;
  const payload = rustOptionInner(type);
  if (payload) {
    const inner = rowStorage(payload, acceptsOwned);
    return inner && { kind: "option", inner, storage: `Option<${inner.storage}>` };
  }
  const sequence = rustSequenceLayout(type);
  if (sequence?.owned) {
    const inner = rowStorage(sequence.item, acceptsOwned);
    return inner && { kind: "sequence", inner, boxed: sequence.boxed, storage: `Vec<${inner.storage}>` };
  }
  const pointer = rustSharedPointer(type) ?? rustPinnedValue(type);
  const input = pointer?.input ?? rustSizedBoxInner(type);
  if (input && !(pointer?.pinned && input.startsWith("&"))) {
    const inner = rowStorage(input, acceptsOwned);
    return inner && { kind: "owner", inner, storage: inner.storage, constructor: pointer?.constructor ?? "Box::new" };
  }
  const tuple = rustTupleFields(type);
  const types = tuple ?? rustFixedArrayFields(type);
  if (!types) return undefined;
  const fields = types.map((field) => rowStorage(field, acceptsOwned));
  if (fields.includes(undefined)) return undefined;
  // Jayess uses one positional layout for tuple and fixed-array fields.
  const storage = `(${fields.map(({ storage }) => `${storage},`).join(" ")})`;
  return { kind: "aggregate", fields, array: !tuple, storage };
}

export function rustBorrowedRow(type, acceptsOwned) {
  if (!type.includes("&")) return undefined;
  const plan = rowStorage(type, acceptsOwned);
  return plan?.kind === "owned" ? undefined : plan;
}
