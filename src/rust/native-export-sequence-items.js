import { isNullableType } from "../semantic/value-types.js";
import { nativeExportBuffer } from "./native-export-buffers.js";
import { nativeScalarParameter, nativeScalarResult } from "./native-export-scalars.js";

const layouts = new Map([
  ["number", { rust: "f64", label: "Number", read: "*item", write: "item" }],
  ["boolean", { rust: "u8", label: "Boolean", read: "*item != 0", write: "u8::from(item)" }],
  ["null", { rust: "u8", label: "Null", read: "{ let _ = item; () }", write: "{ let _ = item; 0_u8 }" }],
  ["string", { label: "String", buffer: true }],
  ["bytes", { label: "Bytes", buffer: true }],
]);

export function itemConversion(type, input) {
  const layout = layouts.get(isNullableType(type) ? type.inner : type);
  if (!layout) return undefined;
  if (!isNullableType(type)) {
    const buffer = layout.buffer && nativeExportBuffer(type, "item", input);
    return { label: layout.label, rust: buffer?.abiType ?? layout.rust,
      releaseLabel: layout.label.toLowerCase(), releaseItem: buffer?.dispose?.("item"),
      declarations: buffer?.declarations ?? [], expression: input ? buffer?.input ?? layout.read : buffer?.result ?? layout.write, copy: !layout.buffer };
  }
  const conversion = nativeExportBuffer(type, "item", input)
    ?? (input ? nativeScalarParameter(type, "item") : nativeScalarResult(type, "item"));
  return { label: `Nullable${layout.label}`, rust: conversion.abiType, copy: !layout.buffer,
    releaseLabel: `nullable_${layout.label.toLowerCase()}`,
    releaseItem: conversion.dispose?.("item"),
    declarations: conversion.declarations ?? [conversion.declaration],
    expression: input ? conversion.input : conversion.result };
}
