import { wrapAsyncBody } from "./async-body.js";
import { parseGeneratorBody } from "./generator-body.js";

export function parseCallableBody(cursor, parameters, offset, { asynchronous, generator }) {
  if (generator) return parseGeneratorBody(cursor, parameters);
  const body = cursor.functionBody();
  return asynchronous ? wrapAsyncBody(cursor, body, parameters, offset) : body;
}
