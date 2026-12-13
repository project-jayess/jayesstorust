import { urlFields } from "./url-runtime.js";
import { isNullableType } from "../semantic/value-types.js";
import { readField } from "./emit-object.js";

export function emitUrlFields(type) {
  return urlFields.map((field) => {
    const index = type.fields.findIndex(([name]) => name === field);
    const slotType = type.fields[index]?.[1];
    if (slotType === undefined || slotType === "null") return '""';
    const fieldValue = readField("parts", { index, type: slotType, slotType, sparse: type.sparse });
    return type.sparse || isNullableType(slotType) ? `${fieldValue}.as_deref().unwrap_or("")` : `&${fieldValue}`;
  }).join(", ");
}
