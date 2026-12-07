import { emitThrow } from "./emit-exceptions.js";
import { emitJsonAccess } from "./emit-json-access.js";
import { emitJson } from "./emit-json.js";
import { xmlDataParse } from "./xml-data-parse.js";
import { xmlDataName, xmlDataWrite } from "./xml-data-write.js";

export function emitXml(operation, [input], [type]) {
  const failure = emitThrow(`format!("${operation}: {}", error)`);
  const parse = operation === "xml.parse";
  const value = parse || type === "jsonValue" ? input : emitJsonAccess("json.parse", [emitJson(input, type)]);
  return `{
    use crate::JayessJson as Json;
    use std::rc::Rc;
    ${xmlDataName}
    let input = ${value};
    ${parse ? `
      use std::collections::BTreeMap;
      ${xmlDataParse}
      let options = roxmltree::ParsingOptions { allow_dtd: false, ..Default::default() };
      let document = roxmltree::Document::parse_with_options(&input, options).unwrap_or_else(|error| { ${failure} });
      convert(document.root_element(), 0).unwrap_or_else(|error| { ${failure} })
    ` : `
      ${xmlDataWrite}
      let mut output = String::new();
      write(&input, &mut output, 0).unwrap_or_else(|error| { ${failure} });
      Rc::<str>::from(output)
    `}
  }`;
}
