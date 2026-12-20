import { join } from "jayess:array";
import { xmlReaderRuntime, xmlWriterRuntime } from "../rust/xml-data-runtime.js";

export function runtimeXmlData() {
  return join([xmlWriterRuntime("super"), `
pub fn xml_isMarkup(args: Vec<V>) -> V {
    V::Bool(value_kind(&args[0]) == "markup")
}

pub fn xml_stringify(args: Vec<V>) -> V {
    let value = json_data(&args[0], "xml.stringify: expected a JSON-compatible node object");
    V::text(jayess_xml_write::format(&value).unwrap_or_else(|error| fault(&format!("xml.stringify: {error}"))))
}
`], "");
}

export function runtimeXmlParse(alias) {
  return join([xmlReaderRuntime("super", alias), `
pub fn xml_parse(args: Vec<V>) -> V {
    V::Json(jayess_xml_read::parse(text(&args[0])).unwrap_or_else(|error| fault(&format!("xml.parse: {error}"))))
}
`], "");
}
