import { nativeExportBuffer } from "./native-export-buffers.js";
import { nativeExportSequence } from "./native-export-sequences.js";
import { nativeScalarParameter, nativeScalarResult } from "./native-export-scalars.js";

export function nativeExportParameter(type, arg, aggregateItem) {
  return nativeExportBuffer(type, arg, true) ?? nativeExportSequence(type, arg, true, aggregateItem)
    ?? nativeScalarParameter(type, arg);
}

export function nativeExportResult(type, call, aggregateItem, stored) {
  return nativeExportBuffer(type, call, false) ?? nativeExportSequence(type, call, false, aggregateItem)
    ?? nativeScalarResult(type, call, stored);
}
