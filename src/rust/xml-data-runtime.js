import { xmlDataParse } from "./xml-data-parse.js";
import { xmlDataName, xmlDataWrite } from "./xml-data-write.js";

export const xmlDependency = { name: "roxmltree", alias: "roxmltree", location: { version: "=0.21.1" } };

export function xmlReaderRuntime(jsonScope, alias) {
  return `
mod jayess_xml_read {
  use ${jsonScope}::{JayessJson as Json, JsonValue};
  use std::{collections::BTreeMap, rc::Rc};
  use ::${alias} as roxmltree;
  ${xmlDataName}
  ${xmlDataParse}
}
`;
}

export function xmlWriterRuntime(jsonScope) {
  return `
mod jayess_xml_write {
  use ${jsonScope}::JayessJson as Json;
  use std::rc::Rc;
  ${xmlDataName}
  ${xmlDataWrite}
}
`;
}
