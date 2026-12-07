import { emitDotenv } from "./emit-dotenv.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitFilesystem } from "./emit-filesystem.js";
import { emitIniParse } from "./emit-ini-parse.js";
import { emitJson } from "./emit-json.js";
import { emitJsonAccess } from "./emit-json-access.js";
import { emitToml } from "./emit-toml.js";
import { iniDocument } from "../stdlib/ini.js";
import { stringDictionary } from "../stdlib/string-dictionary.js";

const asJson = (value, type) => type === "jsonValue" ? value : emitJsonAccess("json.parse", [emitJson(value, type)]);

export function emitConfig(operation, args, types) {
  const name = operation.slice("config.".length);
  if (name.startsWith("load")) return emitLoad(name, args[0]);
  const expected = emitThrow(`"${operation}: expected a configuration object"`);
  const [base, second, fallback] = args;
  const setup = `let base = ${asJson(base, types[0])};
    let second = ${name === "merge" ? asJson(second, types[1]) : second};
    ${name === "get" ? `let fallback = ${asJson(fallback, types[2])};` : ""}
    let crate::JayessJson::Object(fields) = base.as_ref() else { ${expected} };`;
  if (name === "merge") return `{
    ${setup}
    let crate::JayessJson::Object(overlay) = second.as_ref() else { ${expected} };
    let mut merged = fields.clone();
    merged.extend(overlay.iter().map(|(key, value)| (key.clone(), value.clone())));
    std::rc::Rc::new(crate::JayessJson::Object(merged))
  }`;
  const missing = name === "get" ? "fallback"
    : `{ ${emitThrow('format!("config.requireKey: missing key {}", second)')} }`;
  return `{ ${setup} fields.get(second.as_ref()).cloned().unwrap_or_else(|| ${missing}) }`;
}

function emitLoad(name, input) {
  const parsers = {
    Json: emitJsonAccess("json.parse", ["text"]),
    Toml: emitToml("toml.parse", ["text"], ["string"]),
    Ini: asJson(emitIniParse("text"), iniDocument),
    Dotenv: asJson(emitDotenv("dotenv.parse", "text"), stringDictionary),
  };
  const format = name.slice(4, -4);
  const select = `match format.as_str() {
    "json" => ${parsers.Json}, "toml" => ${parsers.Toml},
    "ini" => ${parsers.Ini}, "env" => ${parsers.Dotenv},
    _ => unreachable!(),
  }`;
  return `{
    let path = ${input};
    ${format ? "" : `let file = std::path::Path::new(path.as_ref());
      let format = if file.file_name().and_then(|name| name.to_str()).is_some_and(|name| name.eq_ignore_ascii_case(".env")) {
        "env".to_string()
      } else {
        file.extension().and_then(|ext| ext.to_str()).unwrap_or("").to_ascii_lowercase()
      };
      if !matches!(format.as_str(), "json" | "toml" | "ini" | "env") {
        ${emitThrow('format!("config.load: unsupported extension for {}", path)')}
      }`}
    let text = ${emitFilesystem("fs.readTextSync", ["path"], `config.${name}`)};
    let config = ${format ? parsers[format] : select};
    if !matches!(config.as_ref(), crate::JayessJson::Object(_)) {
      ${emitThrow(`"config.${name}: expected a configuration object"`)}
    }
    config
  }`;
}
