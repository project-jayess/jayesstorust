import { jsonQuote } from "./json-quote.js";
import { yamlParse } from "./yaml-parse.js";
import { yamlWrite } from "./yaml-write.js";

export function yamlRuntime(jsonScope) {
  return `
mod jayess_yaml {
  use ${jsonScope}::{JayessJson as Json, JsonValue, _jayess_read_json, _jayess_write_json};
  use std::{collections::BTreeMap, rc::Rc};
  ${jsonQuote}
  ${yamlParse}
  ${yamlWrite}
}
`;
}
