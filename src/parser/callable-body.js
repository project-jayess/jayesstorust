import { withAsyncGenerator, wrapAsyncBody } from "./async-body.js";
import { parseGeneratorBody } from "./generator-body.js";

export function parseCallableBody(cursor, parameters, offset, { asynchronous, generator }) {
  if (generator && !asynchronous) return withAsyncGenerator(cursor, false, () => parseGeneratorBody(cursor, parameters));
  const body = withAsyncGenerator(cursor, asynchronous && generator, cursor.functionBody);
  return asynchronous ? wrapAsyncBody(cursor, body, parameters, offset, generator) : body;
}
