import { functionType, recordType } from "../semantic/value-types.js";

const frame = recordType([
  ["width", "number"], ["height", "number"], ["viewportWidth", "number"],
  ["scaleFactor", "number"], ["deltaSeconds", "number"], ["closing", "boolean"],
]);

export const browserRendererFields = [
  ["attachRenderer", functionType(["number", functionType(["nativeWindow", frame], "boolean", true)], "boolean", true)],
  ["detachRenderer", functionType([], "boolean", true)],
];
