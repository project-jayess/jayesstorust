import { collectRustSequenceRows } from "./emit-rust-sequence-rows.js";
import { emitRustTextBuffer, emitRustTextReference } from "./emit-rust-stored-text.js";

export function collectRustTextBuffers(item, value, lifted, prepare) {
  return collectRustSequenceRows(value, lifted, false, (row) => emitRustTextBuffer(item, row, prepare));
}

export function collectRustTextReferences(item, storage, lifted, target) {
  return collectRustSequenceRows(storage, lifted, false, (row) => emitRustTextReference(item, row), target);
}

export function prepareRustStoredTextSequence(item, value, setup, lifted, prepare, target) {
  const storage = `${value}_text_items`;
  // Collect all owned buffers before creating references to their contents.
  setup.push(`let ${storage} = ${collectRustTextBuffers(item, value, lifted, prepare)};`);
  return collectRustTextReferences(item, storage, lifted, target);
}
