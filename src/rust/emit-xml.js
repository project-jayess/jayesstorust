import { emitThrow } from "./emit-exceptions.js";
import { emitJsonAccess } from "./emit-json-access.js";
import { emitJson } from "./emit-json.js";
import { xmlDependency, xmlReaderRuntime, xmlWriterRuntime } from "./xml-data-runtime.js";

export function emitXml(operation, [input], [type]) {
  const failure = emitThrow(`format!("${operation}: {}", error)`);
  const parse = operation === "xml.parse";
  const value = parse || type === "jsonValue" ? input : emitJsonAccess("json.parse", [emitJson(input, type)]);
  const runtime = parse ? xmlReaderRuntime("crate", xmlDependency.alias) : xmlWriterRuntime("crate");
  const call = parse ? "jayess_xml_read::parse(&input)" : "jayess_xml_write::format(&input)";
  const result = `${call}.unwrap_or_else(|error| { ${failure} })`;
  return `{
    ${runtime}
    let input = ${value};
    ${parse ? result : `std::rc::Rc::<str>::from(${result})`}
  }`;
}
