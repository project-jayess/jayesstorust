import { nullable, recordType, sequenceType } from "../semantic/value-types.js";

const token = recordType([
  ["type", "string"], ["level", nullable("number")], ["language", nullable("string")], ["text", "string"],
]);

export const markdownBuiltins = new Map([
  ["tokenize", sequenceType(token)], ["toHtml", "string"], ["toSafeHtml", "string"],
].map(([name, returnType]) => [name, { intrinsic: `markdown.${name}`, parameterTypes: ["string"], returnType }]));
