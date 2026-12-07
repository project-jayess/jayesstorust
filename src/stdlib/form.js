import { querystringBuiltins } from "./querystring.js";

export const formBuiltins = new Map([
  ["parseUrlEncoded", querystringBuiltins.get("parse")],
  ["stringifyUrlEncoded", querystringBuiltins.get("stringify")],
  ["field", querystringBuiltins.get("get")],
  ["setField", querystringBuiltins.get("set")],
]);
