import { mimeTable } from "../rust/mime-runtime.js";

export const mimeTypes = mimeTable.trim().split(/\r?\n/u).map((line) => {
  const [type, ...extensions] = line.split(" ");
  return [type, extensions];
});

export const mimeBuiltins = new Map([
  ["lookup", "string"], ["extension", "string"], ["isText", "boolean"], ["charset", "string"],
].map(([name, returnType]) => [name, {
  intrinsic: `mime.${name}`, parameterTypes: ["string"], returnType,
}]));
